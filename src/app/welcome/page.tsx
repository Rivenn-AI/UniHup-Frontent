import type { Metadata } from 'next';
import { Welcome } from '@/libs/components/welcome/Welcome';

export const metadata: Metadata = { title: { absolute: 'Nexora, the whole university in one place' } };

export default function Page() {
	return <Welcome />;
}
