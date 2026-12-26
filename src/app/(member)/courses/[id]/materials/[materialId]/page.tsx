import type { Metadata } from 'next';
import { MaterialView } from '@/libs/components/learning/MaterialView';

export const metadata: Metadata = { title: 'Learning material' };

export default function Page() {
	return <MaterialView />;
}
