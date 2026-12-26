import { CourseShell } from '@/libs/components/course/CourseShell';

export default async function CourseLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	return <CourseShell courseId={id}>{children}</CourseShell>;
}
