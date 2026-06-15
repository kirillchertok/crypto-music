use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};
use std::str::FromStr;

declare_id!("9BhgCUJUuSJtgUDzQJCfnHcNcCC5UrZVhFzexvDDZjKJ");

const ADMIN_LIST_SEED: &[u8] = b"admin-list";
const TREASURY_AUTHORITY_SEED: &[u8] = b"treasury-authority";

const MAX_ADMINS: usize = 64;
const MAX_BATCH_SIZE: usize = 100;
const MIN_SUBSCRIPTION_AMOUNT: u64 = 1;

// TODO: ВСТАВЬТЕ СЮДА АДРЕС ВАШЕГО SPL TOKEN MINT
const EXPECTED_TOKEN_MINT: &str = "58eCn5p7m79SqjWqEqMVYh99G1HrNmUXEMYgRDX3MzgG";

#[program]
pub mod contract {
    use super::*;

    pub fn initialize(ctx: Context<InitializeAccounts>, admins: Vec<Pubkey>) -> Result<()> {
        require!(admins.len() <= MAX_ADMINS, ErrorCode::TooManyAdmins);

        let payer = ctx.accounts.payer.key();
        let mut admins = admins;

        if !admins.contains(&payer) {
            admins.push(payer);
        }
        require!(admins.len() <= MAX_ADMINS, ErrorCode::TooManyAdmins);

        let admin_list = &mut ctx.accounts.admin_list;
        admin_list.authority = payer;
        admin_list.admins = admins;
        admin_list.bump = ctx.bumps.admin_list;

        Ok(())
    }

    pub fn subscribe(ctx: Context<SubscribeAccounts>, amount: u64) -> Result<()> {
        require!(
            amount >= MIN_SUBSCRIPTION_AMOUNT,
            ErrorCode::InvalidSubscriptionAmount
        );

        assert_expected_mint(&ctx.accounts.token_mint.key())?;
        require_keys_eq!(
            ctx.accounts.user_token_account.mint,
            ctx.accounts.token_mint.key(),
            ErrorCode::InvalidTokenMint
        );
        require_keys_eq!(
            ctx.accounts.treasury_token_account.mint,
            ctx.accounts.token_mint.key(),
            ErrorCode::InvalidTokenMint
        );

        let cpi_accounts = Transfer {
            from: ctx.accounts.user_token_account.to_account_info(),
            to: ctx.accounts.treasury_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };

        token::transfer(
            CpiContext::new(ctx.accounts.token_program.key(), cpi_accounts),
            amount,
        )?;

        emit!(SubscriptionPaid {
            user: ctx.accounts.user.key(),
            amount,
            mint: ctx.accounts.token_mint.key(),
        });

        Ok(())
    }

    pub fn batch_payout<'info>(
        ctx: Context<'info, BatchPayoutAccounts<'info>>,
        recipients: Vec<Pubkey>,
        amounts: Vec<u64>,
    ) -> Result<()> {
        require!(recipients.len() == amounts.len(), ErrorCode::LengthMismatch);
        require!(!recipients.is_empty(), ErrorCode::EmptyBatch);
        require!(recipients.len() <= MAX_BATCH_SIZE, ErrorCode::BatchTooLarge);
        require!(
            ctx.remaining_accounts.len() == recipients.len(),
            ErrorCode::RecipientAccountsMismatch
        );

        let admin = ctx.accounts.admin.key();
        require!(
            ctx.accounts.admin_list.admins.contains(&admin),
            ErrorCode::Unauthorized
        );

        assert_expected_mint(&ctx.accounts.token_mint.key())?;
        require_keys_eq!(
            ctx.accounts.treasury_token_account.mint,
            ctx.accounts.token_mint.key(),
            ErrorCode::InvalidTokenMint
        );
        require_keys_eq!(
            ctx.accounts.treasury_token_account.owner,
            ctx.accounts.treasury_authority.key(),
            ErrorCode::InvalidTreasuryTokenAccountOwner
        );

        let signer_seeds: &[&[&[u8]]] = &[&[
            TREASURY_AUTHORITY_SEED,
            &[ctx.bumps.treasury_authority],
        ]];

        let mut total_amount: u64 = 0;

        for (index, recipient_token_account_info) in ctx.remaining_accounts.iter().enumerate() {
            require!(
                recipient_token_account_info.is_writable,
                ErrorCode::RecipientTokenAccountMustBeWritable
            );

            let recipient_token_account: Account<TokenAccount> =
                Account::try_from(recipient_token_account_info)?;

            require_keys_eq!(
                recipient_token_account.owner,
                recipients[index],
                ErrorCode::RecipientOwnerMismatch
            );
            require_keys_eq!(
                recipient_token_account.mint,
                ctx.accounts.token_mint.key(),
                ErrorCode::InvalidTokenMint
            );

            let amount = amounts[index];
            require!(amount > 0, ErrorCode::InvalidPayoutAmount);

            total_amount = total_amount
                .checked_add(amount)
                .ok_or(ErrorCode::AmountOverflow)?;

            let cpi_accounts = Transfer {
                from: ctx.accounts.treasury_token_account.to_account_info(),
                to: recipient_token_account_info.to_account_info(),
                authority: ctx.accounts.treasury_authority.to_account_info(),
            };

            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.key(),
                    cpi_accounts,
                    signer_seeds,
                ),
                amount,
            )?;
        }

        emit!(BatchPayoutExecuted {
            admin,
            recipients_count: recipients.len() as u32,
            total_amount,
            mint: ctx.accounts.token_mint.key(),
        });

        Ok(())
    }

    pub fn add_admin(ctx: Context<ManageAdminsAccounts>, new_admin: Pubkey) -> Result<()> {
        let admin_list = &mut ctx.accounts.admin_list;
        let current_admin = ctx.accounts.current_admin.key();

        require!(
            admin_list.admins.contains(&current_admin),
            ErrorCode::Unauthorized
        );
        require!(
            !admin_list.admins.contains(&new_admin),
            ErrorCode::AdminAlreadyExists
        );
        require!(admin_list.admins.len() < MAX_ADMINS, ErrorCode::TooManyAdmins);

        admin_list.admins.push(new_admin);

        emit!(AdminAdded {
            by: current_admin,
            new_admin,
        });

        Ok(())
    }

    pub fn remove_admin(
        ctx: Context<ManageAdminsAccounts>,
        admin_to_remove: Pubkey,
    ) -> Result<()> {
        let admin_list = &mut ctx.accounts.admin_list;
        let current_admin = ctx.accounts.current_admin.key();

        require!(
            admin_list.admins.contains(&current_admin),
            ErrorCode::Unauthorized
        );
        require!(
            admin_list.admins.contains(&admin_to_remove),
            ErrorCode::AdminNotFound
        );
        require!(admin_list.admins.len() > 1, ErrorCode::CannotRemoveLastAdmin);

        admin_list.admins.retain(|admin| *admin != admin_to_remove);

        emit!(AdminRemoved {
            by: current_admin,
            removed_admin: admin_to_remove,
        });

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeAccounts<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        init,
        payer = payer,
        space = AdminList::INIT_SPACE,
        seeds = [ADMIN_LIST_SEED],
        bump
    )]
    pub admin_list: Account<'info, AdminList>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SubscribeAccounts<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,

    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,

    pub token_mint: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct BatchPayoutAccounts<'info> {
    pub admin: Signer<'info>,

    #[account(seeds = [ADMIN_LIST_SEED], bump = admin_list.bump)]
    pub admin_list: Account<'info, AdminList>,

    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,

    /// CHECK: PDA authority used as signer for treasury transfers.
    #[account(seeds = [TREASURY_AUTHORITY_SEED], bump)]
    pub treasury_authority: UncheckedAccount<'info>,

    pub token_mint: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ManageAdminsAccounts<'info> {
    pub current_admin: Signer<'info>,

    #[account(mut, seeds = [ADMIN_LIST_SEED], bump = admin_list.bump)]
    pub admin_list: Account<'info, AdminList>,
}

#[account]
pub struct AdminList {
    pub authority: Pubkey,
    pub admins: Vec<Pubkey>,
    pub bump: u8,
}

impl AdminList {
    // 8 bytes discriminator + Pubkey authority + Vec length prefix + MAX_ADMINS pubkeys + bump
    pub const INIT_SPACE: usize = 8 + 32 + 4 + (MAX_ADMINS * 32) + 1;
}

#[event]
pub struct SubscriptionPaid {
    pub user: Pubkey,
    pub amount: u64,
    pub mint: Pubkey,
}

#[event]
pub struct BatchPayoutExecuted {
    pub admin: Pubkey,
    pub recipients_count: u32,
    pub total_amount: u64,
    pub mint: Pubkey,
}

#[event]
pub struct AdminAdded {
    pub by: Pubkey,
    pub new_admin: Pubkey,
}

#[event]
pub struct AdminRemoved {
    pub by: Pubkey,
    pub removed_admin: Pubkey,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Слишком много администраторов")]
    TooManyAdmins,
    #[msg("Вы не авторизованы для этой операции")]
    Unauthorized,
    #[msg("Неверная сумма подписки")]
    InvalidSubscriptionAmount,
    #[msg("Неверный mint токена")]
    InvalidTokenMint,
    #[msg("Длины recipients и amounts должны совпадать")]
    LengthMismatch,
    #[msg("Batch не может быть пустым")]
    EmptyBatch,
    #[msg("Batch слишком большой")]
    BatchTooLarge,
    #[msg("Количество recipient token accounts не совпадает с recipients")]
    RecipientAccountsMismatch,
    #[msg("Recipient token account должен быть writable")]
    RecipientTokenAccountMustBeWritable,
    #[msg("Owner recipient token account не совпадает с адресом получателя")]
    RecipientOwnerMismatch,
    #[msg("Неверная сумма выплаты")]
    InvalidPayoutAmount,
    #[msg("Переполнение суммы")]
    AmountOverflow,
    #[msg("Treasury token account должен принадлежать treasury authority PDA")]
    InvalidTreasuryTokenAccountOwner,
    #[msg("Администратор уже существует")]
    AdminAlreadyExists,
    #[msg("Администратор не найден")]
    AdminNotFound,
    #[msg("Нельзя удалить последнего администратора")]
    CannotRemoveLastAdmin,
    #[msg("Невалидный адрес ожидаемого токена в константе EXPECTED_TOKEN_MINT")]
    InvalidExpectedMintAddress,
}

fn assert_expected_mint(actual_mint: &Pubkey) -> Result<()> {
    let expected = Pubkey::from_str(EXPECTED_TOKEN_MINT)
        .map_err(|_| error!(ErrorCode::InvalidExpectedMintAddress))?;

    require_keys_eq!(expected, *actual_mint, ErrorCode::InvalidTokenMint);

    Ok(())
}
