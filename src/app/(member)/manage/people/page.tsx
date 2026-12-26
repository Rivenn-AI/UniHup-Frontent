import type { Metadata } from 'next';
import { People } from '@/libs/components/admin/People';

export const metadata: Metadata = { title: 'People' };

export default async function Page({ searchParams }: PageProps<'/manage/people'>) {
	const { show } = await searchParams;
	return <People startType={show === 'teachers' ? 'TEACHER' : 'STUDENT'} />;
}
