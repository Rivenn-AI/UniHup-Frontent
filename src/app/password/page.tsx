import type { Metadata } from 'next';
import { FirstPassword } from '@/libs/components/member/FirstPassword';

export const metadata: Metadata = { title: 'Change password' };

export default function Page() {
	return <FirstPassword />;
}
