// Interpret the actual paginated student endpoint instead of assuming a list.
// Keep the client directory bounded. Search applies to loaded records, and
// visibly warns when an institution exceeds the client-side search window.
const noStudents = data=>data?.message==='No students found';
export function listOrEmpty(data, emptyMessage) {
    if (Array.isArray(data)) return data;
    if (data?.message===emptyMessage) return [];
    throw new Error('Invalid list response');
}
function studentPage(data) {
    if(noStudents(data)) return {modifiedStudents:[],total:0,totalPage:0};
    if(!Array.isArray(data?.modifiedStudents)||!Number.isSafeInteger(data.total)||data.total<0||!Number.isSafeInteger(data.totalPage)||data.totalPage<0) throw new Error('Invalid student page');
    return data;
}
export async function fetchAdminStudentCount(api) {
    const {data}=await api.get('/Student/Students',{params:{page:1,limit:1}});
    return studentPage(data).total;
}
export async function fetchAdminStudentDirectory(api,maxPages=10) {
    const get=async page=>studentPage((await api.get('/Student/Students',{params:{page,limit:100}})).data);
    const first=await get(1);
    const rows=new Map(first.modifiedStudents.map(row=>[row._id,row]));
    for(let page=2;page<=Math.min(first.totalPage,maxPages);page++) {
        const result=await get(page);
        for(const row of result.modifiedStudents)rows.set(row._id,row);
    }
    return {students:[...rows.values()],total:first.total,complete:rows.size===first.total};
}
