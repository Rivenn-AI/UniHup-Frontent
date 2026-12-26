import { API_URL } from './config';
import type { CheckInResult, DeviceState } from './types';

/**
 * The scanner signs every request with its own Ed25519 key. The private key is created in this browser,
 * cannot be exported from it and is kept in IndexedDB; the API knows the public key only.
 */
interface Identity {
	deviceId: string;
	privateKey: CryptoKey;
}
const DATABASE = 'unihub-scanner';
const STORE = 'identity';
const KEY = 'device';

const openStore = async (mode: IDBTransactionMode) => {
	const database = await new Promise<IDBDatabase>((resolve, reject) => {
		const request = indexedDB.open(DATABASE, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
	const transaction = database.transaction(STORE, mode);
	const finished = new Promise<void>((resolve, reject) => {
		transaction.oncomplete = () => resolve();
		transaction.onabort = transaction.onerror = () => reject(transaction.error);
	}).finally(() => database.close());
	return { store: transaction.objectStore(STORE), finished };
};

export const readIdentity = async () => {
	const { store, finished } = await openStore('readonly');
	const request = store.get(KEY);
	await finished;
	return request.result as Identity | undefined;
};
const saveIdentity = async (identity: Identity) => {
	const { store, finished } = await openStore('readwrite');
	store.put(identity, KEY);
	await finished;
};
export const forgetIdentity = async () => {
	const { store, finished } = await openStore('readwrite');
	store.delete(KEY);
	await finished;
};

const toBase64 = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const toHex = (buffer: ArrayBuffer) =>
	[...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

export class ScannerError extends Error {}

/** A tablet may have a wrong clock, and the API refuses a signature older than a minute: its own time is used. */
let clockOffset = 0;
export const correctTime = (deviceTime: number) => deviceTime + clockOffset;

const send = async <Result>(body: string, headers: Record<string, string> = {}) => {
	const response = await fetch(`${API_URL}/graphql`, {
		method: 'POST',
		headers: { 'content-type': 'application/json', ...headers },
		body,
		signal: AbortSignal.timeout(10_000),
	});
	const serverTime = Date.parse(response.headers.get('date') ?? '');
	if (serverTime) clockOffset = serverTime - Date.now();
	const { data, errors } = (await response.json()) as {
		data?: Result;
		errors?: { message: string | string[] }[];
	};
	if (errors?.length) {
		const { message } = errors[0];
		throw new ScannerError(Array.isArray(message) ? message[0] : message);
	}
	return data as Result;
};

const sendSigned = async <Result>(
	identity: Identity,
	query: string,
	variables: object = {},
	isRetry = false,
): Promise<Result> => {
	const body = JSON.stringify({ query, variables });
	const usedOffset = clockOffset;
	const time = String(correctTime(Date.now()));
	const hash = toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body)));
	const message = new TextEncoder().encode(`${identity.deviceId}.${time}.${hash}`);
	const signature = await crypto.subtle.sign('Ed25519', identity.privateKey, message);
	try {
		return await send<Result>(body, {
			'x-device-id': identity.deviceId,
			'x-device-time': time,
			'x-device-signature': toBase64(signature),
		});
	} catch (error) {
		// The refusal carried the right time: when ours was far from it, sign once more.
		const wasWrong = Math.abs(clockOffset - usedOffset) > 5_000;
		if (isRetry || !wasWrong || !(error instanceof ScannerError)) throw error;
		return await sendSigned<Result>(identity, query, variables, true);
	}
};

export const activate = async (deviceId: string, activationCode: string): Promise<Identity> => {
	const keys = (await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])) as CryptoKeyPair;
	const publicKey = toBase64(await crypto.subtle.exportKey('spki', keys.publicKey));
	const input = {
		deviceId,
		activationCode,
		devicePublicKey: `-----BEGIN PUBLIC KEY-----\n${publicKey}\n-----END PUBLIC KEY-----\n`,
	};
	const query = 'mutation ($input: DeviceActivationInput!) { activateDevice(input: $input) }';
	const identity = { deviceId, privateKey: keys.privateKey };
	// Saved first: the code works once, so a key lost after activation would need a new code.
	await saveIdentity(identity);
	try {
		await send(JSON.stringify({ query, variables: { input } }));
	} catch (error) {
		await forgetIdentity();
		throw error;
	}
	return identity;
};

export const heartbeat = async (identity: Identity) => {
	const { deviceHeartbeat } = await sendSigned<{ deviceHeartbeat: DeviceState }>(
		identity,
		'mutation { deviceHeartbeat { deviceName classroomName lessons { _id lessonStartAt lessonEndAt } } }',
	);
	return deviceHeartbeat;
};

export const checkIn = async (identity: Identity, input: { qrToken: string } | { cardNo: string }) => {
	const { checkInByDevice } = await sendSigned<{ checkInByDevice: CheckInResult }>(
		identity,
		`mutation ($input: CheckInInput!) { checkInByDevice(input: $input) {
			memberFullName memberImage courseTitle attendanceStatus checkedInAt isRepeated
		} }`,
		{ input },
	);
	return checkInByDevice;
};
export type { Identity };
