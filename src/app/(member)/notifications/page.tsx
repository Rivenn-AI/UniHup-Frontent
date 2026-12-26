import type { Metadata } from 'next';
import { Notifications } from '@/libs/components/member/Notifications';

export const metadata: Metadata = { title: 'Notifications' };

export default function Page() {
	return <Notifications />;
}
