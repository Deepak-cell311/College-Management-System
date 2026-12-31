import {describe,it,expect,vi} from 'vitest';
import {fetchAdminStudentCount,fetchAdminStudentDirectory,listOrEmpty} from './adminDirectory';
const rows=Array.from({length:205},(_,i)=>({_id:String(i+1),name:'Fiction '+(i+1)}));
describe('actual admin student pagination contract',()=>{
    it('loads the actual total independently of the first page size',async()=>{
        const api={get:vi.fn(async()=>({data:{modifiedStudents:[rows[0]],page:1,total:205,totalPage:205}}))};
        expect(await fetchAdminStudentCount(api)).toBe(205);
        expect(api.get).toHaveBeenCalledWith('/Student/Students',{params:{page:1,limit:1}});
    });
    it('loads all three pages with real response objects',async()=>{
        const api={get:vi.fn(async(_path,{params})=>({data:{modifiedStudents:rows.slice((params.page-1)*100,params.page*100),total:205,totalPage:3}}))};
        const result=await fetchAdminStudentDirectory(api);
        expect(result).toEqual({students:rows,total:205,complete:true});
        expect(api.get).toHaveBeenCalledTimes(3);
        expect(await fetchAdminStudentDirectory(api,1)).toEqual({students:rows.slice(0,100),total:205,complete:false});
    });
    it('handles explicit empty responses but rejects other shapes',async()=>{
        const api={get:vi.fn(async()=>({data:{message:'No students found'}}))};
        expect(await fetchAdminStudentDirectory(api)).toEqual({students:[],total:0,complete:true});
        expect(await fetchAdminStudentCount(api)).toBe(0);
        expect(listOrEmpty({message:'No notices found'},'No notices found')).toEqual([]);
        expect(()=>listOrEmpty({message:'Wrong'},'No notices found')).toThrow();
    });
});
