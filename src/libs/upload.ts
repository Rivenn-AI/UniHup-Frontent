import type { ApolloClient } from '@apollo/client';
import { COMPLETE_FILE_UPLOAD, CREATE_FILE_UPLOAD } from '@/apollo/mutations';
import type { FileGroup, FileSummary } from './types';

/** Sends the bytes straight to the storage. XHR, because fetch cannot report upload progress. */
const put = (url: string, headers: { name: string; value: string }[], file: File, onProgress: (part: number) => void) =>
	new Promise<void>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('PUT', url);
		for (const { name, value } of headers) {
			// The browser sets these two itself and refuses them from a script.
			if (!/^(content-length|host)$/i.test(name)) xhr.setRequestHeader(name, value);
		}
		xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
		xhr.onerror = () => reject(new Error('The upload was interrupted. Check your connection and try again.'));
		xhr.onload = () =>
			xhr.status < 300 ? resolve() : reject(new Error('The storage refused this file. Choose it again.'));
		xhr.send(file);
	});

/** Asks for a signed address, uploads, then lets the API check the real type and size. */
export const uploadFile = async (
	client: ApolloClient,
	fileGroup: FileGroup,
	file: File,
	onProgress: (part: number) => void = () => {},
): Promise<FileSummary> => {
	const input = { fileGroup, fileName: file.name, fileSize: file.size };
	const created = await client.mutate({ mutation: CREATE_FILE_UPLOAD, variables: { input } });
	const upload = created.data!.createFileUpload;
	await put(upload.uploadUrl, upload.uploadHeaders, file, onProgress);
	const completed = await client.mutate({ mutation: COMPLETE_FILE_UPLOAD, variables: { id: upload.fileId } });
	const { _id, fileName, fileType, fileSize } = completed.data!.completeFileUpload;
	return { fileId: _id, fileName, fileType, fileSize };
};
