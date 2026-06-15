```ts
import { AnchorProvider, BN, Program, Idl } from "@coral-xyz/anchor";

import { Connection, PublicKey } from "@solana/web3.js";

import { getAssociatedTokenAddress } from "@solana/spl-token";

import idl from "./idl.json";

/*
|--------------------------------------------------------------------------
| Константы контракта
|--------------------------------------------------------------------------
*/

export const PROGRAM_ID = new PublicKey(
  "9BhgCUJUuSJtgUDzQJCfnHcNcCC5UrZVhFzexvDDZjKJ",
);

export const TOKEN_MINT = new PublicKey(
  "58eCn5p7m79SqjWqEqMVYh99G1HrNmUXEMYgRDX3MzgG",
);

/*
|--------------------------------------------------------------------------
| PDA адреса
|--------------------------------------------------------------------------
| Должны совпадать с сидом в контракте
|
| ADMIN_LIST_SEED = "admin-list"
| TREASURY_AUTHORITY_SEED = "treasury-authority"
|--------------------------------------------------------------------------
*/

export const [ADMIN_LIST_PDA] = PublicKey.findProgramAddressSync(
  [Buffer.from("admin-list")],
  PROGRAM_ID,
);

export const [TREASURY_AUTHORITY_PDA] = PublicKey.findProgramAddressSync(
  [Buffer.from("treasury-authority")],
  PROGRAM_ID,
);

/*
|--------------------------------------------------------------------------
| Создание Anchor Program
|--------------------------------------------------------------------------
*/

export function getProgram(connection: Connection, wallet: any) {
  const provider = new AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });

  return new Program(idl as Idl, PROGRAM_ID, provider);
}

/*
|--------------------------------------------------------------------------
| Главный сервис контракта
|--------------------------------------------------------------------------
*/

export class ContractService {
  private program: Program;

  constructor(connection: Connection, wallet: any) {
    this.program = getProgram(connection, wallet);
  }

  /*
  ------------------------------------------------------------------------
  ИНИЦИАЛИЗАЦИЯ КОНТРАКТА
  ------------------------------------------------------------------------
  Вызывать только один раз после деплоя.
  ------------------------------------------------------------------------
  */
  async initialize(admins: string[] = []) {
    const adminPubkeys = admins.map((a) => new PublicKey(a));

    return this.program.methods
      .initialize(adminPubkeys)
      .accounts({
        payer: this.program.provider.publicKey,
        adminList: ADMIN_LIST_PDA,
      })
      .rpc();
  }

  /*
  ------------------------------------------------------------------------
  ПОЛУЧИТЬ СПИСОК АДМИНОВ
  ------------------------------------------------------------------------
  */
  async getAdmins() {
    return this.program.account.adminList.fetch(ADMIN_LIST_PDA);
  }

  /*
  ------------------------------------------------------------------------
  ДОБАВИТЬ АДМИНА
  ------------------------------------------------------------------------
  */
  async addAdmin(adminAddress: string) {
    return this.program.methods
      .addAdmin(new PublicKey(adminAddress))
      .accounts({
        currentAdmin: this.program.provider.publicKey,
        adminList: ADMIN_LIST_PDA,
      })
      .rpc();
  }

  /*
  ------------------------------------------------------------------------
  УДАЛИТЬ АДМИНА
  ------------------------------------------------------------------------
  */
  async removeAdmin(adminAddress: string) {
    return this.program.methods
      .removeAdmin(new PublicKey(adminAddress))
      .accounts({
        currentAdmin: this.program.provider.publicKey,
        adminList: ADMIN_LIST_PDA,
      })
      .rpc();
  }

  /*
  ------------------------------------------------------------------------
  ПОЛУЧИТЬ ATA ПОЛЬЗОВАТЕЛЯ
  ------------------------------------------------------------------------
  */
  async getUserTokenAccount(user: PublicKey) {
    return getAssociatedTokenAddress(TOKEN_MINT, user);
  }

  /*
  ------------------------------------------------------------------------
  ПОЛУЧИТЬ TREASURY ATA
  ------------------------------------------------------------------------
  ВАЖНО:
  treasury ATA должен принадлежать PDA
  treasury-authority
  ------------------------------------------------------------------------
  */
  async getTreasuryTokenAccount() {
    return getAssociatedTokenAddress(TOKEN_MINT, TREASURY_AUTHORITY_PDA, true);
  }

  /*
  ------------------------------------------------------------------------
  ОПЛАТА ПОДПИСКИ
  ------------------------------------------------------------------------
  amount = количество токенов
  В минимальных единицах токена.
  ------------------------------------------------------------------------
  */
  async subscribe(amount: number) {
    const user = this.program.provider.publicKey!;

    const userAta = await this.getUserTokenAccount(user);

    const treasuryAta = await this.getTreasuryTokenAccount();

    return this.program.methods
      .subscribe(new BN(amount))
      .accounts({
        user,
        userTokenAccount: userAta,
        treasuryTokenAccount: treasuryAta,
        tokenMint: TOKEN_MINT,
      })
      .rpc();
  }

  /*
  ------------------------------------------------------------------------
  BATCH PAYOUT
  ------------------------------------------------------------------------
  recipients = массив адресов кошельков
  amounts = массив сумм
  recipientTokenAccounts = ATA получателей
  ------------------------------------------------------------------------
  */
  async batchPayout(recipients: string[], amounts: number[]) {
    const treasuryAta = await this.getTreasuryTokenAccount();

    const recipientPubkeys = recipients.map((r) => new PublicKey(r));

    const recipientATAs = await Promise.all(
      recipientPubkeys.map((user) =>
        getAssociatedTokenAddress(TOKEN_MINT, user),
      ),
    );

    return this.program.methods
      .batchPayout(
        recipientPubkeys,
        amounts.map((amount) => new BN(amount)),
      )
      .accounts({
        admin: this.program.provider.publicKey,

        adminList: ADMIN_LIST_PDA,

        treasuryTokenAccount: treasuryAta,

        treasuryAuthority: TREASURY_AUTHORITY_PDA,

        tokenMint: TOKEN_MINT,
      })
      .remainingAccounts(
        recipientATAs.map((ata) => ({
          pubkey: ata,
          isSigner: false,
          isWritable: true,
        })),
      )
      .rpc();
  }
}
```
