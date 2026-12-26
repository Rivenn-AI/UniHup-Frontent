'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { UniversityProfile } from '@/libs/types';

/** Case, accents and the many apostrophes of Uzbek names do not matter while searching. */
const simplify = (text: string) =>
	text
		.normalize('NFD')
		.replace(/[\u0300-\u036f'’‘ʻʼ`]/g, '')
		.toLowerCase()
		.trim();

/** A field to type a part of the name in, and the universities that match. The form gets the code of the chosen one. */
export function UniversityPicker({ list, startCode }: { list: UniversityProfile[]; startCode: string }) {
	const id = useId();
	const input = useRef<HTMLInputElement>(null);
	const options = useRef<HTMLUListElement>(null);
	/** Two universities may share a name: only then the code tells them apart. */
	const nameOf = ({ universityName, universityCode }: UniversityProfile) =>
		list.filter((item) => item.universityName === universityName).length > 1
			? `${universityName} (${universityCode})`
			: universityName;
	const [chosen, setChosen] = useState(() => list.find((item) => item.universityCode === startCode));
	const [text, setText] = useState(() => (chosen ? nameOf(chosen) : ''));
	const [isOpen, setOpen] = useState(false);
	const [active, setActive] = useState(0);

	// While the field still shows the chosen name, the whole list is offered.
	const words = chosen ? [] : simplify(text).split(/\s+/).filter(Boolean);
	const found = list.filter((item) => {
		const name = simplify(`${item.universityName} ${item.universityCode}`);
		return words.every((word) => name.includes(word));
	});

	useEffect(() => {
		input.current?.setCustomValidity(text && !chosen ? 'Choose your university from the list.' : '');
	}, [text, chosen]);
	useEffect(() => {
		if (isOpen) options.current?.children[active]?.scrollIntoView({ block: 'nearest' });
	}, [isOpen, active]);

	const open = () => {
		setActive(chosen ? list.indexOf(chosen) : 0);
		setOpen(true);
	};
	const choose = (item: UniversityProfile) => {
		setChosen(item);
		setText(nameOf(item));
		setOpen(false);
	};
	const onKeyDown = (event: React.KeyboardEvent) => {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!isOpen) open();
			else if (found.length) {
				setActive((active + (event.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
			}
		} else if (event.key === 'Enter' && isOpen) {
			event.preventDefault();
			if (found[active]) choose(found[active]);
		} else if (event.key === 'Escape') setOpen(false);
	};

	return (
		<div className="combo">
			<input
				ref={input}
				role="combobox"
				aria-label="University"
				aria-expanded={isOpen}
				aria-controls={`${id}-list`}
				aria-autocomplete="list"
				aria-activedescendant={isOpen && found[active] ? `${id}-${active}` : undefined}
				placeholder="Search your university"
				autoComplete="off"
				spellCheck={false}
				required
				value={text}
				onFocus={(event) => {
					event.target.select(); // typing replaces the name
					open();
				}}
				onClick={() => !isOpen && open()}
				onBlur={() => {
					setOpen(false);
					// One match left: the person has typed enough.
					if (!chosen && words.length && found.length === 1) choose(found[0]);
				}}
				onChange={(event) => {
					setText(event.target.value);
					setChosen(undefined);
					setActive(0);
					setOpen(true);
				}}
				onKeyDown={onKeyDown}
			/>
			<input type="hidden" name="universityCode" value={chosen?.universityCode ?? ''} />
			{isOpen && (
				<ul ref={options} id={`${id}-list`} role="listbox" aria-label="Universities">
					{found.map((item, index) => (
						<li
							key={item.universityCode}
							id={`${id}-${index}`}
							role="option"
							aria-selected={index === active}
							onMouseDown={(event) => event.preventDefault()} // keeps the focus in the field
							onClick={() => choose(item)}
						>
							{nameOf(item)}
						</li>
					))}
				</ul>
			)}
			<p className={isOpen && !found.length ? 'combo__none' : 'visually-hidden'} role="status">
				{isOpen && !found.length ? 'No university with this name.' : ''}
			</p>
		</div>
	);
}
