use anchor_lang::prelude::*;

declare_id!("BWsU8Xfp7JivNdp1qnugC13DsmHmEHR97Q38wd7BrUJa");

#[program]
pub mod contract {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
