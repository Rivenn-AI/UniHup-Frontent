import type { Metadata } from 'next';
import { Messages } from '@/libs/components/message/Messages';

export const metadata: Metadata = { title: 'Messages' };

export default function Page() {
	return <Messages />;
}
