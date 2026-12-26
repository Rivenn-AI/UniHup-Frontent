import type { Metadata } from 'next';
import { LoginForm } from '@/libs/components/member/LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

export default function Page() {
	return <LoginForm />;
}
