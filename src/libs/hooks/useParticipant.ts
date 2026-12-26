import { useQuery } from '@apollo/client/react';
import { GET_PARTICIPANTS } from '@/apollo/queries';

/** The name of a chosen classmate. The API has no search by id, so it looks at the first 100 people. */
export const useParticipant = (courseId: string, memberId: string | null) => {
	const { data } = useQuery(GET_PARTICIPANTS, {
		variables: { input: { page: 1, limit: 100, courseId } },
		skip: !memberId,
	});
	return data?.getCourseParticipants.list.find((item) => item._id === memberId);
};
