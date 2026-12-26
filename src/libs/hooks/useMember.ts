import { createContext, useContext } from 'react';
import type { Member } from '../types';

export const MemberContext = createContext<Member | null>(null);

/** The signed-in member. Pages inside AppShell always have one. */
export const useMember = () => {
	const member = useContext(MemberContext);
	if (!member) throw new Error('useMember is used outside AppShell');
	return member;
};
