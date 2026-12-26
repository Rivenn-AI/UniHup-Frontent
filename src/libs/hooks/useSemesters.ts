import { useQuery } from '@apollo/client/react';
import { GET_SEMESTERS } from '@/apollo/queries';
import type { Semester } from '../types';
import { useNow } from './useNow';

const time = (value: string) => new Date(value).getTime();
const day = (value: string, clock: string) => time(`${value.slice(0, 10)}T${clock}`);

/** The running semester, and the one whose registration is open or opens next. */
export const useSemesters = () => {
	const now = useNow();
	const { data, error, refetch } = useQuery(GET_SEMESTERS, { variables: { input: { page: 1, limit: 100 } } });
	const list = data?.getSemesters.list;
	const current = list?.find(
		(item) => day(item.semesterStartDate, '00:00:00') <= now && now <= day(item.semesterEndDate, '23:59:59'),
	);
	const isOpen = (item: Semester) => time(item.registrationStartAt) <= now && now < time(item.registrationEndAt);
	const upcoming = list
		?.filter((item) => time(item.registrationStartAt) > now)
		.sort((a, b) => time(a.registrationStartAt) - time(b.registrationStartAt))[0];
	const open = list?.find(isOpen);
	const isPast = (item: Semester) => day(item.semesterEndDate, '23:59:59') < now;
	return { isLoaded: !!list, semesters: list ?? [], error, refetch, current, open, upcoming, isPast };
};
