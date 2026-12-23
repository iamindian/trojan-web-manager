import "./index.css";
import { createRoot } from "react-dom/client";
import { defer, createBrowserRouter, RouterProvider, redirect } from "react-router-dom";
import { Provider } from "react-redux";
import configureStore from './configureStore'
import axios from "axios";
import Layout from './components/Layout'
import { I18nProvider } from './i18n/I18nProvider'
const prefix = import.meta.env.VITE_API_PREFIX;
const store = configureStore();
const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [

      {
        path: "/admin/:id?",
        lazy: () => import("./pages/Admin"),
        loader: async ({ params }) => {
          if (sessionStorage.getItem("isAuthenticated") === 'false') {
            return redirect("/login")
          }
          const { id } = params;
          if (!id) {
            return defer({
              userPromise: Promise.resolve(
                {
                  data: {
                    users: [{
                      username: "",
                    }],
                    total: 1,
                  }
                }
              )
            });
          }
          try {
            const userPromise = axios.get(`${prefix}/users`, { params: { offset: 0, limit: 1, id } });
            return defer({
              userPromise
            })
          } catch (e) {
            if (e.response.status === 401) {
              return redirect("/login")
            } else {
              throw e;
            }

          }



        }
      },
      {
        index: true,
        lazy: () => import("./pages/App"),
      },
      {
        path: "/login",
        lazy: () => import("./pages/Login"),
      },
      {
        path: "/users",
        lazy: () => import("./pages/Users"),
        loader: async () => {
          if (sessionStorage.getItem("isAuthenticated") === 'false') {
            return redirect("/login")
          }
          return {}
        }
      },
    ],
  },

]);
createRoot(document.getElementById("root")).render(

  <Provider store={store}>
    <I18nProvider>
      <RouterProvider router={router}>

      </RouterProvider>
    </I18nProvider>
  </Provider>

);
