/* React (limited use): interactive feature explorer for the E-commerce project.
   Written with React.createElement so no build step or JSX compiler is needed. */
(function () {
  "use strict";
  var root = document.getElementById("features-root");
  if (!root || !window.React || !window.ReactDOM) return; // keeps the plain HTML list as fallback

  var h = React.createElement;

  // EDIT THIS LIST to change the project features shown on the page.
  var FEATURES = [
    { text: "User registration and login", group: "Accounts" },
    { text: "Google account authentication", group: "Accounts" },
    { text: "User profile and order history", group: "Accounts" },
    { text: "Product listings and categories", group: "Shopping" },
    { text: "Product search and filtering", group: "Shopping" },
    { text: "Product details", group: "Shopping" },
    { text: "Shopping cart", group: "Shopping" },
    { text: "Wishlist", group: "Shopping" },
    { text: "Checkout interface", group: "Shopping" },
    { text: "Location tracking", group: "Experience" },
    { text: "Responsive design", group: "Experience" }
  ];
  var TABS = ["All", "Accounts", "Shopping", "Experience"];

  function FeatureExplorer() {
    var state = React.useState("All");
    var active = state[0], setActive = state[1];
    var shown = FEATURES.filter(function (f) { return active === "All" || f.group === active; });

    return h(React.Fragment, null,
      h("div", { className: "feature-tabs", role: "tablist", "aria-label": "Feature categories" },
        TABS.map(function (t) {
          return h("button", {
            key: t, type: "button", role: "tab", "aria-selected": t === active,
            className: "feature-tab" + (t === active ? " active" : ""),
            onClick: function () { setActive(t); }
          }, t);
        })
      ),
      h("ul", { className: "feature-list" },
        shown.map(function (f) { return h("li", { key: f.text }, f.text); })
      )
    );
  }

  ReactDOM.createRoot(root).render(h(FeatureExplorer));
})();
