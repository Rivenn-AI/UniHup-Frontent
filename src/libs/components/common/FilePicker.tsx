'use client';

import { useApolloClient } from '@apollo/client/react';
import { useId, useState } from 'react';
import { errorMessage } from '@/libs/errors';
import { checkFile, describeFile, fileRules } from '@/libs/files';
import type { FileGroup, FileSummary } from '@/libs/types';
import { uploadFile } from '@/libs/upload';

/** Uploads at once. The parent keeps the finished files and sends their ids with its form. */
export function FilePicker({
	group,
	label,
	files,
	onChange,
	max = 10,
	extensions = fileRules[group].extensions,
	onBusy,
}: {
	group: FileGroup;
	label: string;
	files: FileSummary[];
	onChange: (update: (files: FileSummary[]) => FileSummary[]) => void;
	max?: number;
	extensions?: string[];
	onBusy?: (busy: boolean) => void;
}) {
	const id = useId();
	const client = useApolloClient();
	const [progress, setProgress] = useState<{ name: string; part: number } | null>(null);
	const [error, setError] = useState('');

	const add = async (chosen: File[]) => {
		setError('');
		if (files.length + chosen.length > max) {
			setError(max === 1 ? 'Choose one file.' : `No more than ${max} files.`);
			return;
		}
		onBusy?.(true);
		try {
			for (const file of chosen) {
				const problem = checkFile(file, extensions, fileRules[group]);
				if (problem) throw new Error(problem);
				setProgress({ name: file.name, part: 0 });
				const done = await uploadFile(client, group, file, (part) => setProgress({ name: file.name, part }));
				onChange((before) => [...before, done]);
			}
		} catch (reason) {
			setError(errorMessage(reason));
		} finally {
			setProgress(null);
			onBusy?.(false);
		}
	};

	return (
		<div className="picker">
			{files.length > 0 && (
				<ul>
					{files.map((file) => (
						<li key={file.fileId}>
							<span>{describeFile(file)}</span>
							<button
								type="button"
								className="link"
								aria-label={`Remove ${file.fileName}`}
								onClick={() => onChange((before) => before.filter((item) => item.fileId !== file.fileId))}
							>
								Remove
							</button>
						</li>
					))}
				</ul>
			)}
			{progress ? (
				<label>
					Uploading {progress.name}
					<progress max={1} value={progress.part} />
				</label>
			) : (
				files.length < max && (
					<>
						<label className="btn" htmlFor={id}>
							{label}
						</label>
						<input
							id={id}
							className="visually-hidden"
							type="file"
							multiple={max > 1}
							accept={extensions.join(',')}
							onChange={(event) => {
								const chosen = [...(event.target.files ?? [])];
								event.target.value = '';
								if (chosen.length) void add(chosen);
							}}
						/>
						<p className="field__hint">{extensions.join(', ')}</p>
					</>
				)
			)}
			{error && (
				<p className="error" role="alert">
					{error}
				</p>
			)}
		</div>
	);
}
