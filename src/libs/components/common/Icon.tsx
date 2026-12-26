const paths = {
	menu: 'M4 7h16M4 12h16M4 17h16',
	close: 'M6 6l12 12M18 6 6 18',
	sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1.100 1.100M17.300 17.300l1.100 1.100M5.600 18.400l1.100-1.100M17.300 6.700l1.100-1.100',
	moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',
	home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
	subjects: 'M12 6.5C10 5 7 4.5 3.5 4.5v13C7 17.5 10 18 12 19.5c2-1.5 5-2 8.5-2v-13C17 4.5 14 5 12 6.5zM12 6.5v13',
	calendar: 'M5 5.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
	inbox: 'M4 13.5 6.500 5h11L20 13.500V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13.500h4.500a3.500 3.500 0 0 0 7 0H20',
	todo: 'M4 6.5l1.5 1.5L8.5 5M4 16.5l1.5 1.5 3-3M12 7h8M12 17h8',
	bell: 'M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 20a2.2 2.2 0 0 0 4 0',
	message: 'M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7l-4.5 3.5V17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 9.5h8M8 13h5',
	addPage: 'M13 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M9 16h4M9 12h3M18 3v5M15.500 5.500h5',
	record:
		'M12 4 2.500 8.500 12 13l9.500-4.500zM6.500 10.500V16c1.500 1.300 3.300 2 5.500 2s4-.7 5.500-2v-5.500M21.500 8.500V14',
	settings:
		'M4 7h8M18 7h2M4 17h2M12 17h8M15 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM9 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
	leave: 'M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9',
	people:
		'M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 19.500c0-3.300 2.900-5 6.500-5s6.500 1.700 6.500 5M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.800c2.100.6 3.500 2.200 3.500 4.700',
	person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.500 20c0-3.500 3.300-5.500 7.500-5.500s7.500 2 7.500 5.500',
	structure: 'M9 4h6v5H9zM3 15h6v5H3zM15 15h6v5h-6zM12 9v3M6 15v-3h12v3',
	scanner: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10',
	edit: 'M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500',
	key: 'M8 11.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12.700l8.500-8.200M16 8l3 3M13.500 10.300l2 2',
	back: 'M14.500 6l-6 6 6 6',
	next: 'M9.500 6l6 6-6 6',
	remove: 'M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10.500 11v5M13.500 11v5',
	assignment:
		'M7 3.500h7l4 4V20a.5.5 0 0 1-.5.5h-10.500A.5.5 0 0 1 6.500 20V4a.5.5 0 0 1 .5-.5zM14 3.500v4h4M9.500 12h5M9.500 16h5',
	test: 'M12 6.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10v3.500l2.500 1.500M10 3.500h4',
};
export type IconName = keyof typeof paths;

/** Drawn next to words or inside a labelled button, so a screen reader skips it. */
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
	return (
		<svg
			className="icon"
			viewBox="0 0 24 24"
			width={size}
			height={size}
			fill="none"
			stroke="currentColor"
			strokeWidth="1.7"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d={paths[name]} />
		</svg>
	);
}

/** A button without words. Its label is read aloud and shown on hover. */
export function IconButton({
	name,
	label,
	disabled,
	onClick,
}: {
	name: IconName;
	label: string;
	disabled?: boolean;
	onClick: () => void;
}) {
	return (
		<button type="button" className="icon-btn" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
			<Icon name={name} size={20} />
		</button>
	);
}
