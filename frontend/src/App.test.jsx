import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import App from "./App";
import store from "./Redux/Store";
import { clearAdminSession } from "./adminApi";

test("direct navigation to the admin dashboard requires sign-in", async () => {
    clearAdminSession();
    window.history.pushState({}, "", "/admin/home");
    render(<Provider store={store}><App /></Provider>);
    expect(await screen.findByRole("heading", { name: "Admin Login" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/adminLogin");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
});

test("public registration explains admin enrollment without collecting credentials", async () => {
    window.history.pushState({}, "", "/register");
    render(<Provider store={store}><App /></Provider>);
    expect(await screen.findByRole("heading", {name:"Account registration"})).toBeInTheDocument();
    expect(screen.getByText(/does not collect or store a password/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link",{name:"Student sign in"})).toHaveAttribute("href","/studentLogin");
    expect(screen.getByRole("link",{name:"Teacher sign in"})).toHaveAttribute("href","/teacherLogin");
    expect(screen.getByRole("link",{name:"Administrator sign in"})).toHaveAttribute("href","/adminLogin");
});
