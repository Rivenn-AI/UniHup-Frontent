import { AppShell } from '@/libs/components/layout/AppShell';

export default function MemberLayout({ children }: { children: React.ReactNode }) {
	return <AppShell>{children}</AppShell>;
}
