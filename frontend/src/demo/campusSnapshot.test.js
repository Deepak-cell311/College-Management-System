import {describe,it,expect} from 'vitest';
import snapshot from './campusSnapshot.json';
describe('public fictional data snapshot',()=>{
    it('is explicitly fictional and read-only with all major record categories populated',()=>{
        expect(snapshot.fictional).toBe(true);expect(snapshot.readOnly).toBe(true);
        for(const key of ['administrators','teachers','students','subjects','notices','feeItems','complaints','demoReceipts']) expect(snapshot[key].length).toBeGreaterThanOrEqual(50);
        expect(snapshot.classes).toHaveLength(10);
    });
    it('contains only synthetic identifiers and no secrets or account credentials',()=>{
        const names=JSON.stringify(snapshot);
        expect(names).not.toMatch(/"(password|token|secret|email|phone|apiKey|mongoUri|jwt)"\s*:/i);
        expect(names).not.toMatch(/mongodb(?:\+srv)?:\/\/|https?:\/\//i);
        for(const [key,prefix] of [['administrators','administrator-'],['teachers','teacher-'],['students','student-']]) expect(snapshot[key].every(row=>row.id.startsWith(prefix)&&row.name.startsWith('Demo '))).toBe(true);
        const ids=new Set(snapshot.classes.map(row=>row.id));const subjectIds=new Set(snapshot.subjects.map(row=>row.id));
        expect(snapshot.teachers.every(row=>ids.has(row.classId)&&subjectIds.has(row.subjectId))).toBe(true);
        expect(snapshot.students.every(row=>ids.has(row.classId)&&row.subjects.every(s=>subjectIds.has(s.subjectId)))).toBe(true);
        expect(snapshot.demoReceipts.every(r=>r.simulation)).toBe(true);
    });
});
