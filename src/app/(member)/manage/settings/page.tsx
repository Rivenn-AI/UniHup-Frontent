import type { Metadata } from 'next';
import { Settings } from '@/libs/components/admin/Settings';

export const metadata: Metadata = { title: 'Settings' };

export default function Page() {
	return <Settings />;
}
