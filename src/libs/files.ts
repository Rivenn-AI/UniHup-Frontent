import type { FileSummary } from './types';

const documents = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'];
const images = ['.jpg', '.jpeg', '.png', '.webp'];

/** The same limits as the API, so that a wrong file is refused before it is sent. */
export const fileRules = {
	PROFILE: { extensions: images, maxMb: 5, maxVideoMb: 0 },
	MATERIAL: { extensions: [...documents, ...images, '.mp4'], maxMb: 100, maxVideoMb: 2000 },
	ASSIGNMENT: { extensions: [...documents, ...images], maxMb: 50, maxVideoMb: 0 },
	SUBMISSION: { extensions: ['.pdf', '.doc', '.docx', '.mp4'], maxMb: 50, maxVideoMb: 500 },
	MESSAGE: { extensions: [...documents, ...images], maxMb: 20, maxVideoMb: 0 },
};

export const checkFile = (file: File, extensions: string[], rule: { maxMb: number; maxVideoMb: number }) => {
	const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
	if (!extensions.includes(extension)) return `${file.name}: only ${extensions.join(', ')} files are accepted.`;
	const maxMb = extension === '.mp4' ? rule.maxVideoMb : rule.maxMb;
	if (file.size > maxMb * 1024 * 1024) return `${file.name} is larger than ${maxMb} MB.`;
	if (!file.size) return `${file.name} is empty.`;
	return null;
};

export const formatSize = (bytes: number) =>
	bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const describeFile = (file: FileSummary) => `${file.fileName}, ${formatSize(file.fileSize)}`;
