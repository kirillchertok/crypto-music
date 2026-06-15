import { AnchorProvider, BN, Program, type Idl } from '@coral-xyz/anchor';
import { PublicKey, type Connection, type Transaction } from '@solana/web3.js';

import idl from '../idl/contract.json';

export const PROGRAM_ID = new PublicKey('9BhgCUJUuSJtgUDzQJCfnHcNcCC5UrZVhFzexvDDZjKJ');
export const TOKEN_MINT = new PublicKey('58eCn5p7m79SqjWqEqMVYh99G1HrNmUXEMYgRDX3MzgG');

const textEncoder = new TextEncoder();
const encodeSeed = (value: string) => textEncoder.encode(value);

const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

function toUint8Array(value: PublicKey): Uint8Array {
  return value.toBytes();
}

function findProgramAddressSyncWithoutBuffer(seeds: Uint8Array[], programId: PublicKey) {
  return PublicKey.findProgramAddressSync(seeds, programId);
}

function getAssociatedTokenAddressSyncSafe(mint: PublicKey, owner: PublicKey, allowOwnerOffCurve = false) {
  const ownerBytes = toUint8Array(owner);
  const mintBytes = toUint8Array(mint);

  if (!allowOwnerOffCurve && !PublicKey.isOnCurve(ownerBytes)) {
    throw new Error('Owner is not on curve');
  }

  const [address] = findProgramAddressSyncWithoutBuffer(
    [ownerBytes, TOKEN_PROGRAM_ID.toBytes(), mintBytes],
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  return address;
}

export const [ADMIN_LIST_PDA] = PublicKey.findProgramAddressSync(
  [encodeSeed('admin-list')],
  PROGRAM_ID,
);

export const [TREASURY_AUTHORITY_PDA] = PublicKey.findProgramAddressSync(
  [encodeSeed('treasury-authority')],
  PROGRAM_ID,
);

type WalletLike = {
  publicKey: PublicKey | null;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
  signAllTransactions?: (transactions: Transaction[]) => Promise<Transaction[]>;
};

export function getContractProgram(connection: Connection, wallet: WalletLike) {
  const provider = new AnchorProvider(connection, wallet as never, {
    commitment: 'confirmed',
  });

  return new Program(idl as Idl, PROGRAM_ID, provider);
}

export async function getUserTokenAccount(user: PublicKey) {
  return getAssociatedTokenAddressSyncSafe(TOKEN_MINT, user);
}

export async function getTreasuryTokenAccount() {
  return getAssociatedTokenAddressSyncSafe(TOKEN_MINT, TREASURY_AUTHORITY_PDA, true);
}

export async function buildBatchPayoutTransaction(
  connection: Connection,
  wallet: WalletLike,
  recipients: string[],
  amounts: number[],
): Promise<Transaction> {
  const program = getContractProgram(connection, wallet);
  const treasuryTokenAccount = await getTreasuryTokenAccount();
  const recipientPubkeys = recipients.map((recipient) => new PublicKey(recipient));
  const recipientTokenAccounts = await Promise.all(
    recipientPubkeys.map((recipient) => getAssociatedTokenAddressSyncSafe(TOKEN_MINT, recipient)),
  );

  return program.methods
    .batchPayout(
      recipientPubkeys,
      amounts.map((amount) => new BN(amount)),
    )
    .accounts({
      admin: wallet.publicKey,
      adminList: ADMIN_LIST_PDA,
      treasuryTokenAccount,
      treasuryAuthority: TREASURY_AUTHORITY_PDA,
      tokenMint: TOKEN_MINT,
    })
    .remainingAccounts(
      recipientTokenAccounts.map((recipientTokenAccount) => ({
        pubkey: recipientTokenAccount,
        isSigner: false,
        isWritable: true,
      })),
    )
    .transaction();
}

export async function buildAddAdminTransaction(
  connection: Connection,
  wallet: WalletLike,
  newAdminWalletAddress: string,
): Promise<Transaction> {
  const program = getContractProgram(connection, wallet);

  return program.methods
    .addAdmin(new PublicKey(newAdminWalletAddress))
    .accounts({
      currentAdmin: wallet.publicKey,
      adminList: ADMIN_LIST_PDA,
    })
    .transaction();
}

export async function buildSubscribeTransaction(
  connection: Connection,
  wallet: WalletLike,
  amount: number,
): Promise<Transaction> {
  const program = getContractProgram(connection, wallet);
  const user = wallet.publicKey;
  const userTokenAccount = await getUserTokenAccount(user!);
  const treasuryTokenAccount = await getTreasuryTokenAccount();

  return program.methods
    .subscribe(new BN(amount))
    .accounts({
      user,
      userTokenAccount,
      treasuryTokenAccount,
      tokenMint: TOKEN_MINT,
    })
    .transaction();
}

export async function fetchAdminList(connection: Connection, wallet: WalletLike) {
  const program = getContractProgram(connection, wallet);
  return program.account.adminList.fetch(ADMIN_LIST_PDA);
}

export const contractApi = {
  buildBatchPayoutTransaction,
  buildAddAdminTransaction,
  buildSubscribeTransaction,
  getUserTokenAccount,
  getTreasuryTokenAccount,
  fetchAdminList,
  PROGRAM_ID,
  TOKEN_MINT,
};
