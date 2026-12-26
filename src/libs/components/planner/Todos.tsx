'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { CREATE_TODO, REMOVE_TODO, UPDATE_TODO } from '@/apollo/mutations';
import { GET_MY_TODOS } from '@/apollo/queries';
import { useAction } from '@/libs/hooks/useAction';
import { useMember } from '@/libs/hooks/useMember';
import type { Todo } from '@/libs/types';
import { Icon } from '../common/Icon';
import { Empty, Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 50;

export function Todos() {
	const { memberType } = useMember();
	if (memberType !== 'STUDENT' && memberType !== 'TEACHER') {
		return <Empty title="The to-do list is for teachers and students" />;
	}
	return <List />;
}

function List() {
	const [page, setPage] = useState(1);
	const [title, setTitle] = useState('');
	const { data, error, refetch } = useQuery(GET_MY_TODOS, { variables: { input: { page, limit: LIMIT } } });
	const options = { refetchQueries: [GET_MY_TODOS], awaitRefetchQueries: true };
	const [create] = useMutation(CREATE_TODO, options);
	const [update] = useMutation(UPDATE_TODO, options);
	const [remove] = useMutation(REMOVE_TODO, options);
	const { busy, run } = useAction();

	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const { list, metaCounter } = data.getMyTodos;
	const active = list.filter((item) => item.todoStatus === 'ACTIVE');
	const done = list.filter((item) => item.todoStatus === 'DONE');

	const add = async () => {
		const todoTitle = title.trim();
		if (!todoTitle || !(await run(() => create({ variables: { input: { todoTitle } } })))) return;
		setTitle('');
		setPage(1);
	};
	const toggle = ({ _id, todoStatus }: Todo) =>
		run(() => update({ variables: { input: { _id, todoStatus: todoStatus === 'DONE' ? 'ACTIVE' : 'DONE' } } }));
	const drop = ({ _id }: Todo) =>
		run(async () => {
			await remove({ variables: { id: _id } });
			if (list.length === 1 && page > 1) setPage(page - 1);
		});

	const show = (items: Todo[]) => (
		<ul className="todos">
			{items.map((item) => (
				<li key={item._id} className={item.todoStatus === 'DONE' ? 'is-done' : undefined}>
					<label>
						<input
							type="checkbox"
							checked={item.todoStatus === 'DONE'}
							disabled={busy}
							onChange={() => void toggle(item)}
						/>
						<span>{item.todoTitle}</span>
					</label>
					<button disabled={busy} onClick={() => void drop(item)}>
						<Icon name="remove" size={20} />
						<span className="visually-hidden">Delete {item.todoTitle}</span>
					</button>
				</li>
			))}
		</ul>
	);

	return (
		<div className="page page--narrow">
			<h1>To-do</h1>
			<form
				className="todos__form"
				onSubmit={(event) => {
					event.preventDefault();
					void add();
				}}
			>
				<input
					aria-label="New task"
					placeholder="What do you need to do?"
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					maxLength={200}
					autoComplete="off"
				/>
				<button className="btn btn--primary" disabled={busy || !title.trim()}>
					Add
				</button>
			</form>
			{list.length === 0 && (
				<Empty title="Nothing to do yet">
					<p>Write your own tasks here. Only you can see them.</p>
				</Empty>
			)}
			{active.length > 0 && show(active)}
			{done.length > 0 && (
				<section>
					<h2>Done</h2>
					{show(done)}
				</section>
			)}
			<Pagination page={page} limit={LIMIT} total={metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</div>
	);
}
