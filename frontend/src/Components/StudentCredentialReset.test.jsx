import React from "react";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import StudentCredentialReset from "./StudentCredentialReset";
import { adminApi } from "../adminApi";
vi.mock("../adminApi",()=>({adminApi:{get:vi.fn(),put:vi.fn()}}));
const selected={_id:"0123456789abcdef01234567",name:"Fictional Student",rollNum:101};
const fictional="example-fictional-reset-pass";
beforeEach(()=>{vi.clearAllMocks();adminApi.get.mockResolvedValue({data:selected});});
afterEach(cleanup);
async function form(){render(<StudentCredentialReset student={selected}/>);fireEvent.click(screen.getByRole("button",{name:"Verify student identity"}));await screen.findByText("Verified: Fictional Student, roll 101");}
function inputs(p=fictional,c=fictional){fireEvent.change(screen.getByLabelText("New password",{exact:true}),{target:{value:p}});fireEvent.change(screen.getByLabelText("Confirm new password"),{target:{value:c}});}
function confirm(){fireEvent.click(screen.getByRole("checkbox"));}
test("requires current selected identity, matching bounded passwords, explicit confirmation and sends only password",async()=>{
    await form();
    expect(adminApi.get).toHaveBeenCalledWith("/Student/Student/"+selected._id);
    expect(screen.getByLabelText("New password",{exact:true})).toHaveAttribute("type","password");
    expect(screen.getByLabelText("Confirm new password")).toHaveAttribute("autocomplete","new-password");
    const button=screen.getByRole("button",{name:"Confirm password reset"});
    inputs("short","short");confirm();expect(button).toBeDisabled();
    inputs("é".repeat(36)+"x","é".repeat(36)+"x");expect(button).toBeDisabled();
    inputs(fictional,"different");expect(button).toBeDisabled();
    inputs();expect(button).toBeEnabled();
    adminApi.put.mockResolvedValue({status:200,data:selected});
    fireEvent.click(button);
    await screen.findByText(/Password reset confirmed/);
    expect(adminApi.put).toHaveBeenCalledTimes(1);
    expect(adminApi.put).toHaveBeenCalledWith("/Student/Student/"+selected._id,{password:fictional});
    expect(screen.queryByLabelText("New password",{exact:true})).not.toBeInTheDocument();
});
test("changed identity blocks reset",async()=>{
    adminApi.get.mockResolvedValue({data:{...selected,rollNum:102}});
    render(<StudentCredentialReset student={selected}/>);
    fireEvent.click(screen.getByRole("button",{name:"Verify student identity"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("selected student record has changed");
    expect(adminApi.put).not.toHaveBeenCalled();
});
test("lost response or service error clears fields and requires explicit separate action",async()=>{
    await form();inputs();confirm();
    adminApi.put.mockRejectedValue(new Error("simulated lost response"));
    fireEvent.click(screen.getByRole("button",{name:"Confirm password reset"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("Reset not confirmed");
    expect(screen.queryByRole("button",{name:"Confirm password reset"})).not.toBeInTheDocument();
    expect(adminApi.put).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button",{name:/I have checked with the student/}));
    await screen.findByText("Verified: Fictional Student, roll 101");
    expect(screen.getByLabelText("New password",{exact:true})).toHaveValue("");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByRole("button",{name:"Confirm password reset"})).toBeDisabled();
    expect(adminApi.put).toHaveBeenCalledTimes(1);
});
test("no duplicate write while saving, explicit cancellation makes no request",async()=>{
    await form();inputs();confirm();
    let resolve;
    adminApi.put.mockImplementation(()=>new Promise(r=>{resolve=r;}));
    fireEvent.click(screen.getByRole("button",{name:"Confirm password reset"}));
    expect(screen.getByText("Submitting one password reset…")).toBeInTheDocument();
    expect(screen.queryByRole("button",{name:"Confirm password reset"})).not.toBeInTheDocument();
    expect(adminApi.put).toHaveBeenCalledTimes(1);
    resolve({status:200,data:selected});
    await screen.findByText(/Password reset confirmed/);
    fireEvent.click(screen.getByRole("button",{name:"Start a separate reset"}));
    await screen.findByText("Verified: Fictional Student, roll 101");
    fireEvent.click(screen.getByRole("button",{name:"Cancel"}));
    await waitFor(()=>expect(screen.getByRole("button",{name:"Verify student identity"})).toBeInTheDocument());
    expect(adminApi.put).toHaveBeenCalledTimes(1);
});

test("leaving the account tab clears unsent passwords",async()=>{
    const view=render(<StudentCredentialReset student={selected} active={true}/>);
    fireEvent.click(screen.getByRole("button",{name:"Verify student identity"}));
    await screen.findByText("Verified: Fictional Student, roll 101");
    inputs();confirm();
    view.rerender(<StudentCredentialReset student={selected} active={false}/>);
    expect(screen.getByLabelText("New password",{exact:true})).toHaveValue("");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(adminApi.put).not.toHaveBeenCalled();
});
