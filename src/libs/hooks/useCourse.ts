import { createContext, useContext } from 'react';
import type { CourseDetail } from '../types';

export const CourseContext = createContext<{ course: CourseDetail; isInside: boolean } | null>(null);

/** The open subject, and whether the member takes or teaches it. */
export const useCourse = () => {
	const value = useContext(CourseContext);
	if (!value) throw new Error('useCourse is used outside CourseShell');
	return value;
};
