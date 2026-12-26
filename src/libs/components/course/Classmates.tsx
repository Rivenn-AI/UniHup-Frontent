'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_PARTICIPANTS } from '@/apollo/queries';
import { plural } from '@/libs/config';
import { useCourse } from '@/libs/hooks/useCourse';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { Empty, Failed, Loading, Pagination } from '../common/ui';
import { Avatar } from '../common/Avatar';
import { SearchBox } from '../common/SearchBox';

const LIMIT = 30;

export function Classmates() {
	const member = useMember();
	const { course } = useCourse();
	const [search, setSearch] = useState({ page: 1, text: '' });
	const { data, error, refetch } = useQuery(GET_PARTICIPANTS, {
		variables: {
			input: { page: search.page, limit: LIMIT, courseId: course._id, text: search.text || undefined },
		},
	});
	const result = data?.getCourseParticipants;
	const images = useImages(result?.list.map((person) => person.memberImage) ?? []);
	const total = result?.metaCounter?.[0]?.total ?? 0;

	return (
		<>
			<h2>{member.memberType === 'STUDENT' ? 'Classmates' : 'Students'}</h2>
			<SearchBox label="Find by name" onSearch={(text) => setSearch({ page: 1, text })} />
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<Empty title={search.text ? 'Nobody with this name' : 'Nobody has registered yet'} />
			) : (
				<>
					<p className="muted">{plural(total, 'student')}</p>
					<ul className="people">
						{result.list.map((person) => (
							<li key={person._id}>
								<Avatar name={person.memberFullName} src={images.get(person.memberImage ?? '')} />
								<div>
									<h3>
										{person.memberFullName}
										{person._id === member._id && ' (you)'}
									</h3>
									<p className="muted">
										{[person.memberNo, person.programName, person.departmentName].filter(Boolean).join(', ')}
									</p>
									{person._id !== member._id && (
										<Link
											href={`/courses/${course._id}/messages?with=${person._id}`}
											aria-label={`Write to ${person.memberFullName}`}
										>
											Write
										</Link>
									)}
								</div>
							</li>
						))}
					</ul>
					<Pagination
						page={search.page}
						limit={LIMIT}
						total={total}
						onPage={(page) => setSearch({ ...search, page })}
					/>
				</>
			)}
		</>
	);
}
