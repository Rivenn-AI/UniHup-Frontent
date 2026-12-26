'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { WATCH_MATERIAL } from '@/apollo/mutations';
import { GET_COURSE_COUNTERS, GET_MATERIAL, GET_MATERIAL_URL, GET_MATERIALS } from '@/apollo/queries';
import { formatDay, VIDEO_PASS_PERCENT } from '@/libs/config';
import { describeFile } from '@/libs/files';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { useOpenFile } from '@/libs/hooks/useOpenFile';
import type { MaterialWatch } from '@/libs/types';
import { Failed, Loading } from '../common/ui';
import { VideoPlayer } from './VideoPlayer';

export function MaterialView() {
	const { materialId } = useParams<{ materialId: string }>();
	const client = useApolloClient();
	const isStudent = useMember().memberType === 'STUDENT';
	const { course } = useCourse();
	const openFile = useOpenFile();
	// Opening the page marks the material as read, so it always asks the server.
	const { data, error, refetch } = useQuery(GET_MATERIAL, {
		variables: { id: materialId },
		fetchPolicy: 'cache-and-network',
	});
	const [watch] = useMutation(WATCH_MATERIAL);
	const [latest, setLatest] = useState<MaterialWatch | null>(null);
	const material = data?.getMaterial;
	const isLoaded = !!material;

	useEffect(() => {
		if (isLoaded && isStudent) void client.refetchQueries({ include: [GET_COURSE_COUNTERS] });
	}, [client, isLoaded, isStudent]);

	const getUrl = async (isDownload: boolean) => {
		const result = await client.query({
			query: GET_MATERIAL_URL,
			variables: { input: { materialId, isDownload } },
			fetchPolicy: 'no-cache',
		});
		void client.refetchQueries({ include: [GET_MATERIALS] });
		return result.data?.getMaterialUrl.url;
	};

	if (error && !material) return <Failed error={error} retry={() => void refetch()} />;
	if (!material) return <Loading />;
	const { materialFile: file } = material;
	const lesson = material.lessonData;
	const progress = latest ?? material.materialWatch;
	const onPlayed = async (from: number, to: number) => {
		const result = await watch({ variables: { input: { materialId, from, to } } });
		if (result.data) setLatest(result.data.watchMaterial);
	};
	const canDownload = file && (material.materialDownloadable || !isStudent);

	return (
		<>
			<p>
				<Link href={`/courses/${course._id}/materials`}>Learning materials</Link>
			</p>
			<h2>{material.materialTitle}</h2>
			{lesson && (
				<p>
					This video takes the place of the lesson on {formatDay(lesson.lessonStartAt)}.{' '}
					{!isStudent && <Link href={`/courses/${course._id}/attendance/${lesson._id}`}>See who has watched it</Link>}
				</p>
			)}
			{material.materialType === 'VIDEO' && (
				<VideoPlayer
					getUrl={() => getUrl(false)}
					startAt={progress ? resumeAt(progress) : 0}
					onPlayed={progress ? onPlayed : undefined}
				/>
			)}
			{progress && (
				<Watched progress={progress} seconds={material.materialSeconds ?? 1} isClosed={!!lesson?.lessonFinalizedAt} />
			)}
			{material.materialDesc && <p className="prose">{material.materialDesc}</p>}
			{file && <p className="muted">{describeFile(file)}</p>}
			<div className="row">
				{material.materialLink && (
					<a className="btn btn--primary" href={material.materialLink} target="_blank" rel="noopener noreferrer">
						Open the link in a new tab
					</a>
				)}
				{material.materialType === 'DOCUMENT' && (
					<button className="btn btn--primary" onClick={() => void openFile(() => getUrl(false), false)}>
						Read in a new tab
					</button>
				)}
				{canDownload && (
					<button className="btn" onClick={() => void openFile(() => getUrl(true))}>
						Download
					</button>
				)}
			</div>
			{file && !canDownload && !lesson && (
				<p className="muted">Your teacher made this material for reading online only.</p>
			)}
		</>
	);
}

/** The first second that was not watched yet. */
const resumeAt = ({ watchedParts: [first], isComplete }: MaterialWatch) =>
	!isComplete && first && first.from < 1 ? first.to : 0;

function Watched({ progress, seconds, isClosed }: { progress: MaterialWatch; seconds: number; isClosed: boolean }) {
	const { watchedPercent, watchedParts, isComplete } = progress;
	const text = isClosed
		? 'Attendance of this lesson is closed.'
		: isComplete
			? 'This is enough. The lesson counts as attended when your teacher closes attendance.'
			: `Watch at least ${VIDEO_PASS_PERCENT}% before your teacher closes attendance. Skipped parts do not count.`;
	return (
		<div className="watched">
			<div className="watched__bar" aria-hidden="true">
				{watchedParts.map(({ from, to }) => (
					<i key={from} style={{ left: `${(from / seconds) * 100}%`, width: `${((to - from) / seconds) * 100}%` }} />
				))}
			</div>
			<p>
				<strong>{watchedPercent}% watched.</strong> {text}
			</p>
		</div>
	);
}
