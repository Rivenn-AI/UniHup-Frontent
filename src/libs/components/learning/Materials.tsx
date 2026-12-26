'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { CREATE_MATERIAL, REMOVE_MATERIAL, UPDATE_MATERIAL } from '@/apollo/mutations';
import { GET_MATERIALS } from '@/apollo/queries';
import { formatDate, plural } from '@/libs/config';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import type { FileSummary, Material } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm, type FormField } from '../common/EntityForm';
import { FilePicker } from '../common/FilePicker';
import { SearchBox } from '../common/SearchBox';
import { Empty, Failed, Loading, Pagination } from '../common/ui';
import { VideoLessonDialog } from './VideoLesson';

const LIMIT = 30;
const typeNames = { DOCUMENT: 'Document', VIDEO: 'Video', LINK: 'Link' };

export function Materials() {
	const isTeacher = useMember().memberType === 'TEACHER';
	const { course } = useCourse();
	const canEdit = isTeacher && course.courseStatus === 'ACTIVE';
	const [search, setSearch] = useState({ page: 1, text: '' });
	const [edited, setEdited] = useState<Material | 'new' | 'lesson' | null>(null);
	const [removeMaterial] = useMutation(REMOVE_MATERIAL, { refetchQueries: [GET_MATERIALS] });
	const { busy, run } = useAction();
	const { data, error, refetch } = useQuery(GET_MATERIALS, {
		variables: {
			input: { page: search.page, limit: LIMIT, search: { courseId: course._id, text: search.text || undefined } },
		},
	});
	const result = data?.getMaterials;

	const remove = async (item: Material) => {
		const sure = await confirmAction({
			title: `Remove "${item.materialTitle}"?`,
			body: item.lessonId
				? 'The lesson goes back to how it was before the video, and attendance that was not closed yet is lost.'
				: 'Students will not be able to open it any more.',
			action: 'Remove material',
			danger: true,
		});
		if (sure) await run(() => removeMaterial({ variables: { id: item._id } }), 'Material removed');
	};

	return (
		<>
			<div className="row row--between">
				<h2>Learning materials</h2>
				{canEdit && (
					<div className="row">
						<button className="btn" onClick={() => setEdited('lesson')}>
							Add video lesson
						</button>
						<button className="btn btn--primary" onClick={() => setEdited('new')}>
							Add material
						</button>
					</div>
				)}
			</div>
			<SearchBox label="Find a material" onSearch={(text) => setSearch({ page: 1, text })} />
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<Empty title={search.text ? 'No material with this title' : 'No materials yet'}>
					{!search.text && <p>{isTeacher ? 'Add a file, a video or a link.' : 'Your teacher has not added any.'}</p>}
				</Empty>
			) : (
				<ul className="items">
					{result.list.map((item) => (
						<li key={item._id} className={!isTeacher && !item.isViewed ? 'is-new' : undefined}>
							<div>
								<h3>
									<Link href={`/courses/${course._id}/materials/${item._id}`}>{item.materialTitle}</Link>
									{!isTeacher && !item.isViewed && <span className="visually-hidden"> (new)</span>}
								</h3>
								<p className="muted">
									{item.lessonData
										? `Video lesson for ${formatDate(item.lessonData.lessonStartAt)}`
										: typeNames[item.materialType]}
									{item.materialWeek && `, week ${item.materialWeek}`}, added {formatDate(item.createdAt)}
								</p>
							</div>
							{isTeacher && (
								<p className="muted">
									{plural(item.materialViews, 'view')}, {plural(item.materialDownloads, 'download')}
								</p>
							)}
							{canEdit && (
								<div className="row">
									<button className="link" onClick={() => setEdited(item)} aria-label={`Edit ${item.materialTitle}`}>
										Edit
									</button>
									<button
										className="link"
										disabled={busy}
										onClick={() => void remove(item)}
										aria-label={`Remove ${item.materialTitle}`}
									>
										Remove
									</button>
								</div>
							)}
						</li>
					))}
				</ul>
			)}
			<Pagination
				page={search.page}
				limit={LIMIT}
				total={result?.metaCounter?.[0]?.total ?? 0}
				onPage={(page) => setSearch({ ...search, page })}
			/>
			{edited === 'lesson' && <VideoLessonDialog courseId={course._id} onClose={() => setEdited(null)} />}
			{edited && edited !== 'lesson' && (
				<MaterialDialog
					courseId={course._id}
					material={edited === 'new' ? undefined : edited}
					onClose={() => setEdited(null)}
				/>
			)}
		</>
	);
}

function MaterialDialog({
	courseId,
	material,
	onClose,
}: {
	courseId: string;
	material?: Material;
	onClose: () => void;
}) {
	const refetchQueries = [GET_MATERIALS];
	const [create] = useMutation(CREATE_MATERIAL, { refetchQueries });
	const [update] = useMutation(UPDATE_MATERIAL, { refetchQueries });
	const [source, setSource] = useState<'file' | 'link'>('file');
	const [files, setFiles] = useState<FileSummary[]>([]);
	const [isUploading, setUploading] = useState(false);
	const isLink = material ? material.materialType === 'LINK' : source === 'link';

	const fields: FormField[] = [
		{ name: 'materialTitle', label: 'Title', maxLength: 200 },
		{ name: 'materialDesc', label: 'Description', type: 'textarea', maxLength: 5000, isOptional: true },
		{ name: 'materialWeek', label: 'Week', type: 'number', min: 1, max: 60, isOptional: true },
		...(isLink && !material ? [{ name: 'materialLink', label: 'Address', type: 'url' as const, maxLength: 1000 }] : []),
		...(isLink || material?.lessonId
			? []
			: [{ name: 'materialDownloadable', label: 'Students may download it', type: 'check' as const }]),
	];

	return (
		<Dialog title={material ? 'Edit material' : 'Add material'} onClose={onClose}>
			{!material && (
				<fieldset className="checks checks--row">
					<legend>What do you add?</legend>
					<label>
						<input type="radio" checked={source === 'file'} onChange={() => setSource('file')} />A file or video
					</label>
					<label>
						<input type="radio" checked={source === 'link'} onChange={() => setSource('link')} />A link
					</label>
				</fieldset>
			)}
			<EntityForm
				fields={fields}
				values={
					material ? { ...material, materialFile: undefined, lessonData: undefined } : { materialDownloadable: true }
				}
				action={material ? 'Save changes' : 'Add material'}
				isBlocked={isUploading}
				onSubmit={async (values) => {
					if (material) await update({ variables: { input: { _id: material._id, ...values } } });
					else {
						if (!isLink && !files.length) throw new Error('Choose a file first.');
						const file = isLink ? {} : { fileId: files[0].fileId };
						await create({ variables: { input: { courseId, ...values, ...file } } });
					}
					toast(material ? 'Changes saved' : 'Material added');
					onClose();
				}}
			>
				{!material && !isLink && (
					<FilePicker
						group="MATERIAL"
						label="Choose a file"
						max={1}
						files={files}
						onChange={setFiles}
						onBusy={setUploading}
					/>
				)}
			</EntityForm>
		</Dialog>
	);
}
