jest.mock("axios", () => jest.requireActual("../node_modules/axios/dist/browser/axios.cjs"));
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
