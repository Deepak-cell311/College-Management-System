import { useState } from 'react';
export function pageWindow(items, requested, size=12) {
    const totalPages=Math.max(1,Math.ceil(items.length/size));
    const page=Math.min(Math.max(1,requested),totalPages);
    return {page,totalPages,first:items.length?(page-1)*size+1:0,last:Math.min(page*size,items.length),visible:items.slice((page-1)*size,page*size)};
}
export function usePagination(items, query) {
    const [state,setState]=useState({query,requested:1});
    const result=pageWindow(items,state.query===query?state.requested:1);
    return {...result,change:requested=>setState({query,requested})};
}
export function Pagination({pagination,total}) {
    return <div className="workspace-pagination"><p aria-live="polite">Showing {pagination.first}–{pagination.last} of {total}</p><div className="flex gap-2 items-center"><button type="button" onClick={()=>pagination.change(pagination.page-1)} disabled={pagination.page===1}>Previous</button><span>{pagination.page}/{pagination.totalPages}</span><button type="button" onClick={()=>pagination.change(pagination.page+1)} disabled={pagination.page===pagination.totalPages}>Next</button></div></div>;
}
