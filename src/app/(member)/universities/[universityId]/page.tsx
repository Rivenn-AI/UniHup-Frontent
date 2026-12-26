import type { Metadata } from 'next';
import { UniversityPage } from '@/libs/components/admin/Platform';

export const metadata: Metadata = { title: 'University' };

export default function Page() {
	return <UniversityPage />;
}
