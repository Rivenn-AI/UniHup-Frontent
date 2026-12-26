import type { Metadata } from 'next';
import { GiveAssignment } from '@/libs/components/teaching/GiveAssignment';

export const metadata: Metadata = { title: 'Give assignment' };

export default function Page() {
	return <GiveAssignment />;
}
