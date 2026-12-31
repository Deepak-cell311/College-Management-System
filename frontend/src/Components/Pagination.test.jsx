import { describe,it,expect } from 'vitest';
import {pageWindow} from './Pagination';
describe('directory paging',()=>{
 const records=Array.from({length:50},(_,index)=>index+1);
 it('shows 12 records per page and reaches the last two of 50',()=>{expect(pageWindow(records,1).visible).toEqual(records.slice(0,12));expect(pageWindow(records,5)).toEqual({page:5,totalPages:5,first:49,last:50,visible:[49,50]});});
 it('clamps pages after a deletion or filter and handles empty results',()=>{expect(pageWindow(records.slice(0,13),5).page).toBe(2);expect(pageWindow([],5)).toEqual({page:1,totalPages:1,first:0,last:0,visible:[]});});
});
