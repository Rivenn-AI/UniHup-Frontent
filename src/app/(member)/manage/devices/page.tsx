import type { Metadata } from 'next';
import { Devices } from '@/libs/components/admin/Devices';

export const metadata: Metadata = { title: 'Scanners' };

export default function Page() {
	return <Devices />;
}
