import type { Metadata } from 'next';
import { Account } from '@/libs/components/member/Account';

export const metadata: Metadata = { title: 'Account' };

export default function Page() {
	return <Account />;
}
