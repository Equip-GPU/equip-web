/** View titles and crumbs for the app shell top bar (prototype `VIEWS`, plus production pages). */
export interface ViewInfo { title: string; crumb: string; nav: 'marketplace' | 'instances' | 'dashboard' | 'history' | 'docs' | null }

const VIEWS: Array<[RegExp, ViewInfo]> = [
  [/^\/marketplace\/?$/, { title: 'Marketplace', crumb: 'Compute', nav: 'marketplace' }],
  [/^\/checkout\//, { title: 'Configure & pay', crumb: 'Compute / Checkout', nav: 'marketplace' }],
  [/^\/dashboard\/?$/, { title: 'Dashboard', crumb: 'Account', nav: 'dashboard' }],
  [/^\/instances\/?$/, { title: 'Instances', crumb: 'Compute', nav: 'instances' }],
  [/^\/history\/?$/, { title: 'Transaction history', crumb: 'Account', nav: 'history' }],
  [/^\/docs(\/|$)/, { title: 'Documentation', crumb: 'Reference', nav: 'docs' }],
  [/^\/terms\/?$/, { title: 'Terms of Service', crumb: 'Reference / Legal', nav: null }],
  [/^\/privacy\/?$/, { title: 'Privacy Policy', crumb: 'Reference / Legal', nav: null }],
  [/^\/risk-disclosure\/?$/, { title: 'Risk Disclosure', crumb: 'Reference / Legal', nav: null }],
  [/^\/restricted\/?$/, { title: 'Access restricted', crumb: 'Application', nav: null }],
];

export function viewFor(pathname: string): ViewInfo {
  for (const [re, v] of VIEWS) if (re.test(pathname)) return v;
  return { title: 'Application', crumb: 'Application', nav: null };
}
