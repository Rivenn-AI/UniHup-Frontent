import { CourseScope } from '@/libs/components/admin/CourseManager';

export default function Layout({ children }: { children: React.ReactNode }) {
	return <CourseScope>{children}</CourseScope>;
}
