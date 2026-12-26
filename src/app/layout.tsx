import type { Metadata, Viewport } from 'next';
import { Golos_Text } from 'next/font/google';
import { Feedback } from '@/libs/components/common/Feedback';
import '@/scss/main.scss';
import { Providers } from './providers';

// Covers Latin and Cyrillic: subject names come in Uzbek, English and Russian.
const golos = Golos_Text({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-golos', display: 'swap' });

export const metadata: Metadata = {
	title: { default: 'UniHub', template: '%s | UniHub' },
	description: 'Timetable, subject registration, attendance and grades of your university.',
};
export const viewport: Viewport = { themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" className={golos.variable}>
			<body>
				<Providers>
					{children}
					<Feedback />
				</Providers>
			</body>
		</html>
	);
}
