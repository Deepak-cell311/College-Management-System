import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {vi} from 'vitest';
import StudentSupportRequests from './StudentSupportRequests';
import {studentApi} from '../../memberApi';
vi.mock('../../memberApi',()=>({studentApi:{get:vi.fn(),post:vi.fn()}}));
beforeEach(()=>{vi.clearAllMocks();studentApi.get.mockResolvedValue({data:{requests:[],limit:50}});});
afterEach(cleanup);
async function fill(){
    render(<StudentSupportRequests/>);
    await screen.findByText('No support requests yet.');
    fireEvent.change(screen.getByLabelText('Subject'),{target:{value:'Fictional support'}});
    fireEvent.change(screen.getByLabelText('Request details'),{target:{value:'Fictional request description.'}});
}
test('lost response blocks a duplicate send until the current request is read back',async()=>{
    await fill();
    studentApi.post.mockRejectedValue(new Error('lost'));
    fireEvent.click(screen.getByRole('button',{name:'Submit request'}));
    await screen.findByText(/Request save not confirmed/);
    expect(screen.getByRole('button',{name:'Submit request'})).toBeDisabled();
    const payload=studentApi.post.mock.calls[0][1];
    studentApi.get.mockResolvedValue({data:{limit:50,requests:[{...payload,createdAt:'2027-01-01T00:00:00Z',status:'Open',revision:1}]}});
    fireEvent.click(screen.getByRole('button',{name:'Refresh requests'}));
    await screen.findByText('The previously submitted request was found.');
    expect(screen.queryByRole('button',{name:'Retry same request'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Continue'}));
    await waitFor(()=>expect(screen.getByRole('button',{name:'Submit request'})).toBeEnabled());
    expect(studentApi.post).toHaveBeenCalledTimes(1);
});
test('explicit retry after GET reuses the same reference and request payload',async()=>{
    await fill();studentApi.post.mockRejectedValueOnce(new Error('lost')).mockImplementationOnce((_path,v)=>Promise.resolve({data:{...v,createdAt:'2027-01-01T00:00:00Z',status:'Open',revision:1}}));
    fireEvent.click(screen.getByRole('button',{name:'Submit request'}));
    await screen.findByText(/Request save not confirmed/);
    expect(screen.queryByRole('button',{name:'Retry same request'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Refresh requests'}));
    fireEvent.click(await screen.findByRole('button',{name:'Retry same request'}));
    await screen.findByText(/Request submitted/);
    expect(studentApi.post.mock.calls[0][1]).toEqual(studentApi.post.mock.calls[1][1]);
});
