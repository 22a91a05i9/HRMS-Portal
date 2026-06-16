import * as l from 'react'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import './App.css'
import appConfig from './api/config.json'
import { forgotPasswordUser, loginUser, signupUser } from './api/services'
import uiData from './data/ui-data.json'
import screenRegistryData from './data/screen-registry.json'
import geoData from './data/geo-data.json'
import leaveApprovalsData from './data/leave-approvals.json'
import timeSheetData from './data/time-sheet.json'
import employeeDashboardData from './data/employee-dashboard.json'
import leaveManagementData from './data/leave-management.json'
import employeeAttendanceData from './data/employee-attendance.json'
import employeeTrainingData from './data/employee-training.json'
import employeeAnnouncementsData from './data/employee-announcements.json'
import {
  loadMockAppState,
  saveMockAppState,
  mergeViewFormState,
  mergeEmployeeFormState,
  setCandidateBackgroundCheckAction,
  markAttendance,
  applyLeaveRequest,
  approveLeaveRequest,
  rejectLeaveRequest,
  setCandidateOfferDecision,
  downloadPayslip,
  downloadForm16,
  claimReimbursement,
  updatePersonalInfo,
  updateEmploymentInfo,
  addTimeSheetEntry,
} from './mockAppState'
const ANNOUNCEMENT_STATS = employeeAnnouncementsData.stats
const ANNOUNCEMENT_TABS = employeeAnnouncementsData.tabs

function _announcementStatClass(stat, activeStatus) {
  return stat.id === activeStatus && stat.highlightClass ? ` ${stat.highlightClass}` : ''
}

function _renderAnnouncementTabs(activeStatus, setView, options = {}) {
  const { boxed = false, includeDrafts = false, shortLabels = boxed } = options

  return (
    <div className={`announcements-tabs${boxed ? ' boxed' : ''}`}>
      {ANNOUNCEMENT_TABS.map((tab) => (
        <button
          type="button"
          className={`${tab.id === activeStatus ? `active ${tab.activeClass || ''}` : ''}`.trim()}
          onClick={() => setView(tab.view)}
          key={tab.id}
        >
          {shortLabels ? tab.shortLabel : tab.label}
        </button>
      ))}
      {includeDrafts ? <button type="button">Drafts</button> : null}
    </div>
  )
}
const PORTAL_VIEWS = {
  "candidate-onboarding": {
    id: "candidate-onboarding",
    step: 1,
    title: "Personal Details",
    next: "candidate-onboarding-step2"
  },
  "candidate-onboarding-step2": {
    id: "candidate-onboarding-step2",
    step: 2,
    title: "Address History",
    prev: "candidate-onboarding",
    next: "candidate-onboarding-step3"
  },
  "candidate-onboarding-step3": {
    id: "candidate-onboarding-step3",
    step: 3,
    title: "Education Details",
    prev: "candidate-onboarding-step2",
    next: "candidate-onboarding-step4"
  },
  "candidate-onboarding-step4": {
    id: "candidate-onboarding-step4",
    step: 4,
    title: "Work Experience",
    prev: "candidate-onboarding-step3",
    next: "candidate-onboarding-step5"
  },
  "candidate-onboarding-step5": {
    id: "candidate-onboarding-step5",
    step: 5,
    title: "KYC Documents",
    prev: "candidate-onboarding-step4",
    next: "candidate-onboarding-step6"
  },
  "candidate-onboarding-step6": {
    id: "candidate-onboarding-step6",
    step: 6,
    title: "NDA Agreement",
    prev: "candidate-onboarding-step5",
    next: "candidate-onboarding-success"
  },
  "candidate-onboarding-success": {
    id: "candidate-onboarding-success",
    step: 7,
    title: "Success"
  },
  "candidate-dashboard": { id: "candidate-dashboard", title: "Dashboard" },
  "employee-dashboard": { id: "employee-dashboard", title: "Employee Dashboard" },
  "employee-payroll-portal": { id: "employee-payroll-portal", title: "Payroll Portal" }
};
const f = { Fragment, jsx, jsxs }

const p = uiData.storageKeys.activeView
const q = uiData.storageKeys.userName
const AUTH_EMAIL_STORAGE_KEY = 'hrms-auth-email'
const m = uiData.loginContent
const COMPANY_EMAIL_DOMAINS = (
  import.meta.env.VITE_COMPANY_EMAIL_DOMAINS ?? appConfig.auth.companyEmailDomains.join(`,`)
)
  .split(`,`)
  .map((domain) => domain.trim().toLowerCase().replace(/^@+/, ``).replace(/\.+$/g, ``))
  .filter(Boolean);

const PERSONAL_EMAIL_DOMAINS = appConfig.auth.personalEmailDomains;

const HR_EMAIL_DOMAINS = appConfig.auth.hrEmailDomains;
const AUTH_VIEWS = new Set([`login`, `signup`, `forgot`]);
const SCREEN_REGISTRY = screenRegistryData.views ?? {};

function normalizeLegacyView(view) {
  if (view === 'employee-leave-balance-breakdown') return 'employee-leave-balance'
  if (view === 'employee-payroll-tax-form16') return 'candidate-onboarding-step5'
  if (view === 'employee-payroll-insurance') return 'candidate-onboarding-step6'
  if (view === 'employee-personal-info') return 'employee-payroll-personal-info'
  if (view === 'employee-employment-info') return 'employee-payroll-employment-info'
  if (view === 'employee-help-desk') return 'employee-payroll-settings-help'
  if (view === 'employee-team') return 'employee-profile'
  return view
}

function resolveInitialView() {
  if (typeof window === 'undefined') return uiData.defaults.activeView
  if (window.location.pathname === '/signup') return 'signup'
  if (window.location.pathname === '/login') return 'login'

  const storedView = normalizeLegacyView(window.localStorage.getItem(p) ?? uiData.defaults.activeView)
  if (storedView && !AUTH_VIEWS.has(storedView)) return storedView

  const storedIdentity = window.localStorage.getItem(AUTH_EMAIL_STORAGE_KEY) ?? ''
  return normalizeLegacyView(h(storedIdentity))
}

function injectDisplayName(data, displayName) {
  return JSON.parse(
    JSON.stringify(data).replaceAll(`__DISPLAY_NAME__`, displayName),
  )
}

function isCompanyEmailDomain(domain) {
  return COMPANY_EMAIL_DOMAINS.some(
    (companyDomain) => domain === companyDomain || domain.endsWith(`.${companyDomain}`),
  );
}

function isPersonalEmailDomain(domain) {
  return PERSONAL_EMAIL_DOMAINS.some(
    (personalDomain) => domain === personalDomain || domain.endsWith(`.${personalDomain}`),
  );
}

function isAuthView(view){
  return AUTH_VIEWS.has(view);
}
function resolveScreenConfig(view) {
  let currentView = view;
  let hopCount = 0;
  while (currentView && hopCount < 8) {
    const config = SCREEN_REGISTRY[currentView];
    if (!config) return null;
    if (!config.aliasOf) return config;
    currentView = config.aliasOf;
    hopCount += 1;
  }
  return null;
}
function h(e){
  let t=e.trim().toLowerCase();
  if(!t)return`candidate-dashboard`;
  let n=``;
  if(t.includes(`@`)){
    [,n=``]=t.split(`@`);
  }else if(t.includes(`.`)){
    n=t;
  }
  let r=n.trim().replace(/^@+/, ``).replace(/\.+$/g, ``);
  if(!r)return`candidate-dashboard`;
  if(HR_EMAIL_DOMAINS.some((domain) => r === domain || r.endsWith(`.${domain}`))) return `hr-dashboard`;
  if(isCompanyEmailDomain(r))return`employee-dashboard`;
  if(isPersonalEmailDomain(r))return`candidate-dashboard`;
  return`employee-dashboard`
}
function j(e){let t=e.trim();if(!t)return uiData.defaults.displayName;let[n]=t.split(`@`),r=n.replace(/[._-]+/g,` `).trim();return r?r.split(/\s+/).map(e=>e.charAt(0).toUpperCase()+e.slice(1)).join(` `):uiData.defaults.displayName}
function showAuthAlert(message, tone = 'error') {
  if (typeof document === 'undefined') return
  const card = document.querySelector('.login-card')
  if (!card) return
  card.querySelector('.auth-message')?.remove()
  const alert = document.createElement('div')
  alert.className = `auth-message ${tone}`
  alert.setAttribute('role', tone === 'error' ? 'alert' : 'status')
  const title = document.createElement('strong')
  title.textContent = tone === 'error' ? 'Sign in blocked' : 'Account ready'
  const body = document.createElement('span')
  body.textContent = message
  alert.append(title, body)
  const form = card.querySelector('form')
  card.insertBefore(alert, form ?? card.firstChild)
}
function clearAuthAlert() {
  if (typeof document === 'undefined') return
  document.querySelector('.login-card .auth-message')?.remove()
}
function _clearOnboardingAddressExamples(){if(typeof document===`undefined`)return()=>{};let e=document.querySelector(`.onboarding-page`)??document.querySelector(`form`)??document.body;if(!e)return()=>{};let t=new Set([`firstname`,`middlename`,`lastname`,`email`,`phone`,`dateofbirth`,`gender`,`addressline1`,`addressline2`,`city`,`state`,`postalcode`,`country`,`fulladdress`,`zipcode`,`startdate`,`enddate`,`daterange`,`fromdate`,`todate`]),n=()=>{`setAttribute`in e&&(e.setAttribute(`autocomplete`,`off`),e.setAttribute(`data-lpignore`,`true`));[...e.querySelectorAll(`input, textarea, select`)].forEach(e=>{let n=e.tagName?.toLowerCase?.()??``,r=`type`in e?String(e.type??``).toLowerCase():``,i=`name`in e?String(e.name??``).toLowerCase():``;if(r===`file`||r===`hidden`||r===`button`||r===`submit`||r===`reset`||r===`radio`||r===`checkbox`)return;e.setAttribute(`autocomplete`,`off`);e.setAttribute(`data-lpignore`,`true`);e.setAttribute(`data-form-type`,`other`);if(n===`select`&&i.includes(`addresstype`))return;if(t.has(i)){if(`value`in e){e.value=``;try{e.defaultValue=``}catch{}}e.removeAttribute(`value`)}if(n===`select`&&e.selectedIndex===-1)e.selectedIndex=0})},r=window.requestAnimationFrame(()=>n()),i=window.setTimeout(n,0),a=window.setTimeout(n,150),o=window.setTimeout(n,500),s=window.setTimeout(n,1000);return n(),()=>{window.cancelAnimationFrame(r);window.clearTimeout(i);window.clearTimeout(a);window.clearTimeout(o);window.clearTimeout(s)}}
export default function App(){let[e,t]=(0,l.useState)(()=>resolveInitialView()),[displayName,setDisplayName]=(0,l.useState)(()=>typeof window>`u`?uiData.defaults.displayName:window.localStorage.getItem(q)??uiData.defaults.displayName),[n,r]=(0,l.useState)(!1),[i,a]=(0,l.useState)(uiData.defaults.selectedPayslipId),[o,s]=(0,l.useState)(uiData.defaults.selectedOneTimeEarningId),[c,u]=(0,l.useState)(!1),[d,g]=(0,l.useState)(!1),[showClaimReview,setShowClaimReview]=(0,l.useState)(!1),[showPayrollDetails,setShowPayrollDetails]=(0,l.useState)(!1),[showEmployeePayrollDetails,setShowEmployeePayrollDetails]=(0,l.useState)(!1),[showSavePopup,setShowSavePopup]=(0,l.useState)(!1),[mockAppState,setMockAppState]=(0,l.useState)(()=>loadMockAppState()),[experienceType,setExperienceType]=(0,l.useState)(`experienced`),[photoName,setPhotoName]=(0,l.useState)(``),[resumeName,setResumeName]=(0,l.useState)(``),[addressProof1Name,setAddressProof1Name]=(0,l.useState)(``),[addressProof2Name,setAddressProof2Name]=(0,l.useState)(``),[educationCertName,setEducationCertName]=(0,l.useState)(``),photoInputRef=(0,l.useRef)(null),resumeInputRef=(0,l.useRef)(null),addressProof1Ref=(0,l.useRef)(null),addressProof2Ref=(0,l.useRef)(null),educationCertRef=(0,l.useRef)(null),userInitial=(displayName.trim().charAt(0)||`S`).toUpperCase(),candidateBackgroundCheck=mockAppState.candidate?.offerStatus?.backgroundCheck,employeeAttendanceSummary=mockAppState.employee?.attendance?.summary;(0,l.useEffect)(()=>{window.localStorage.setItem(p,e);if(typeof window!==`undefined`){let path=e===`signup`?`/signup`:e===`login`||e===`forgot`?`/login`:`/`;window.location.pathname!==path&&window.history.replaceState(null,``,path)}},[e]);(0,l.useEffect)(()=>{window.localStorage.setItem(q,displayName)},[displayName]);(0,l.useEffect)(()=>{saveMockAppState(mockAppState)},[mockAppState]);(0,l.useEffect)(()=>{if(showSavePopup){let t=setTimeout(()=>setShowSavePopup(!1),3e3);return()=>clearTimeout(t)}},[showSavePopup]);function _persistCurrentViewForm(viewOverride){let t=viewOverride??e;if(isAuthView(t)||typeof document===`undefined`)return;let activeForm=document.querySelector(`form`);if(!activeForm)return;let formData=new FormData(activeForm),payload={};for(let [key,value]of formData.entries())payload[key]=String(value??``);setMockAppState(state=>mergeViewFormState(state,t,payload));setShowSavePopup(!0)}function _hydrateCurrentViewForm(){if(isAuthView(e)||typeof document===`undefined`)return;let activeForm=document.querySelector(`form`);if(!activeForm)return;let savedValues=mockAppState.candidate?.formsByView?.[e]??mockAppState.candidate?.initialForm??{};Object.entries(savedValues).forEach(([key,value])=>{let field=activeForm.elements?.namedItem?.(key);if(field&&`value`in field)field.value=String(value??``)})}function _applyCandidateMockAction(action){if(action===`accept-offer`)setMockAppState(state=>setCandidateOfferDecision(state,`accept`));else if(action===`reject-offer`)setMockAppState(state=>setCandidateOfferDecision(state,`reject`));else setMockAppState(state=>setCandidateBackgroundCheckAction(state,action))}function _applyEmployeeMockAction(action,data){if(action===`mark-attendance`)setMockAppState(state=>markAttendance(state));if(action===`apply-leave`)setMockAppState(state=>applyLeaveRequest(state,data));if(action===`approve-leave`)setMockAppState(state=>approveLeaveRequest(state,data?.id));if(action===`reject-leave`)setMockAppState(state=>rejectLeaveRequest(state,data?.id));if(action===`download-payslip`)setMockAppState(state=>downloadPayslip(state,data?.month));if(action===`download-form16`)setMockAppState(state=>downloadForm16(state));if(action===`claim-reimbursement`)setMockAppState(state=>claimReimbursement(state,data))}function _handleButtonIntent(text){if(text===`mark attendance`)return _applyEmployeeMockAction(`mark-attendance`);if(text===`apply leave`)return _setView(`employee-apply-leave`);if(text===`approve`)return _applyEmployeeMockAction(`approve-leave`);if(text===`reject`)return _applyEmployeeMockAction(`reject-leave`);if(text===`view payroll`||text===`payslip`)return _setView(`employee-payroll-portal`);if(text===`download payslip`)return _applyEmployeeMockAction(`download-payslip`);if(text===`download form 16`)return (_applyEmployeeMockAction(`download-form16`),_setView(`employee-payroll-tax-form16`));if(text.includes(`upload documents & resume step`))return _applyCandidateMockAction(`upload`);if(text===`accept offer`)return (_applyCandidateMockAction(`accept-offer`),_setView(`candidate-offer-status`));if(text===`reject offer`)return _applyCandidateMockAction(`reject-offer`);if(text===`propose new joining date`)return _persistCurrentViewForm(`candidate-offer-review`);if(text===`save for later`)return _persistCurrentViewForm();if(text===`contact hr`)return _persistCurrentViewForm();if(text===`claim`)return _applyEmployeeMockAction(`claim-reimbursement`);if(text===`book`||text===`book now`)return _persistCurrentViewForm();if(text===`manage notifications`||text===`security settings`)return _setView(`employee-payroll-settings-help`);if(text===`view personal info`)return _setView(`employee-personal-info`);if(text===`view employment info`)return _setView(`employee-employment-info`);if(text===`edit`)return _persistCurrentViewForm();if(text===`update`)return _persistCurrentViewForm();return null}async function _(n){n.preventDefault();clearAuthAlert();if(e===`login`){let e=new FormData(n.currentTarget),i=String(e.get(`identity`)??``).trim(),password=String(e.get(`password`)??``);if(!i&&typeof document<`u`){let e=document.querySelector('input[name="identity"], input[type="email"]');i=String(e?.value??``).trim()}try{let auth=await loginUser({email:i,password}),a=auth.defaultView||h(i),name=auth.displayName||j(i);if(typeof window!==`undefined`){window.localStorage.setItem(AUTH_EMAIL_STORAGE_KEY,i)}setDisplayName(name);_setView(a)}catch(error){showAuthAlert(error?.message||`Account not found. Please sign up first.`);return}}if(e===`signup`){let e=new FormData(n.currentTarget),i=String(e.get(`identity`)??``).trim(),password=String(e.get(`password`)??``),name=String(e.get(`fullName`)??e.get(`name`)??``).trim();if(!i&&typeof document<`u`){let e=document.querySelector('#signup-email, input[name="identity"], input[type="email"]');i=String(e?.value??``).trim()}try{await signupUser({email:i,password,name:name||j(i)});setDisplayName(name||j(i));t(`login`);if(typeof window!==`undefined`){window.setTimeout(()=>showAuthAlert(`Signup successful. You can sign in now.`,`success`),0)}}catch(error){let message=error?.message||`Signup failed. Please try again.`;if(message.includes(`already exists`)){t(`login`);if(typeof window!==`undefined`){window.setTimeout(()=>showAuthAlert(`Account already exists. Please sign in.`,`success`),0)}return}showAuthAlert(message);return}}if(e===`forgot`){let e=new FormData(n.currentTarget),i=String(e.get(`identity`)??e.get(`email`)??``).trim();if(!i){showAuthAlert(`Please enter your registered email address.`);return}try{await forgotPasswordUser({email:i});showAuthAlert(`If that email exists, a reset link has been sent.`,`success`);t(`login`)}catch(error){showAuthAlert(error?.message||`Unable to send reset email. Please try again.`);return}}}function v(){if(typeof window!==`undefined`){window.localStorage.removeItem(AUTH_EMAIL_STORAGE_KEY)}t(`login`)}function _setView(nextView){let normalizedView=normalizeLegacyView(nextView);if(typeof window!==`undefined`){window.localStorage.setItem(p,normalizedView)}t(normalizedView)}(0,l.useEffect)(()=>{if(typeof document===`undefined`||isAuthView(e))return;_hydrateCurrentViewForm();let onboardingCleanup=()=>{};if(e===`candidate-onboarding-step2`){onboardingCleanup=_clearOnboardingAddressExamples();setMockAppState(t=>mergeViewFormState(t,`candidate-onboarding-step2`,{addressLine1:``,addressLine2:``,city:``,state:``,postalCode:``,country:``,fullAddress:``,zipCode:``,startDate:``,endDate:``,dateRange:``,fromDate:``,toDate:``}))}let saveButtons=[...document.querySelectorAll(`button`)];let cleanupFns=[];if(e===`candidate-dashboard`){[[`Profile Setup`,`Personal information and emergency contacts`,`candidate-onboarding`],[`Identity Verification`,`Government ID and background check`,`candidate-onboarding-step5`],[`Employment Contracts`,`Review offer and sign required docs`,`candidate-offer-review`],[`Tax Forms`,`W-4 and state withholding forms`,`candidate-onboarding-step5`],[`Benefits Enrollment`,`Choose your health and retirement plan`,`candidate-onboarding-step6`],[`My Offer Status`,`Device preferences and software access`,`candidate-offer-status`]].forEach(([title,subtitle,view])=>{let match=[...document.querySelectorAll(`button,article,section,div`)].find(node=>{let text=(node.textContent??``).replace(/\s+/g,` `).trim();return text.includes(title)&&text.includes(subtitle)});let target=(match?.closest(`button,article,[role="button"],.status-card,.task-card,.journey-card,.dashboard-card,.candidate-card,.portal-card,.action-card,.card`))??match;if(!target)return;let handleClick=n=>{if(n.target instanceof HTMLElement&&n.target.closest(`a,input,select,textarea`))return;n.preventDefault();_setView(view)},handleKey=n=>{if(n.key===`Enter`||n.key===` `){n.preventDefault();_setView(view)}};target.style.cursor=`pointer`;target.setAttribute(`role`,`button`);target.tabIndex=0;target.addEventListener(`click`,handleClick);target.addEventListener(`keydown`,handleKey);cleanupFns.push(()=>target.removeEventListener(`click`,handleClick));cleanupFns.push(()=>target.removeEventListener(`keydown`,handleKey))})}saveButtons.forEach(button=>{let text=(button.textContent??``).trim().toLowerCase();if(!text)return;let clickHandler=null;if(text.includes(`save`)||text.includes(`update`))clickHandler=()=>_persistCurrentViewForm();else if([`mark attendance`,`apply leave`,`view payroll`,`payslip`,`download payslip`,`download form 16`,`accept offer`,`reject offer`,`propose new joining date`,`save for later`,`contact hr`,`claim`,`book`,`book now`,`manage notifications`,`security settings`,`approve`,`reject`,`view personal info`,`view employment info`,`edit`,`download`].includes(text)||text.includes(`upload documents & resume step`))clickHandler=()=>_handleButtonIntent(text);if(clickHandler){button.addEventListener(`click`,clickHandler);cleanupFns.push(()=>button.removeEventListener(`click`,clickHandler))}});let activeForm=document.querySelector(`form`);let formHandler=null;if(activeForm){formHandler=()=>_persistCurrentViewForm();activeForm.addEventListener(`change`,formHandler);activeForm.addEventListener(`input`,formHandler);cleanupFns.push(()=>activeForm.removeEventListener(`change`,formHandler));cleanupFns.push(()=>activeForm.removeEventListener(`input`,formHandler))}return()=>{onboardingCleanup();cleanupFns.forEach(fn=>fn())}},[e,mockAppState.candidate?.formsByView]);(0,l.useEffect)(()=>{if(typeof document===`undefined`)return;if(e===`candidate-offer-status`&&candidateBackgroundCheck){let score=document.querySelector(`.journey-score strong`),scoreLabel=document.querySelector(`.journey-score span`),fill=document.querySelector(`.offer-fill`),actionPill=document.querySelector(`.action-pill`),checkPills=document.querySelectorAll(`.offer-checks .check-pill`),acceptedPill=document.querySelector(`.accepted-pill`);score&&(score.textContent=`${candidateBackgroundCheck.progress}%`);scoreLabel&&(scoreLabel.textContent=`Step progress`);fill&&fill.style.setProperty(`width`,`${candidateBackgroundCheck.progress}%`);actionPill&&(actionPill.textContent=candidateBackgroundCheck.dueLabel);checkPills[1]&&(checkPills[1].innerHTML=`Employment History<br>${candidateBackgroundCheck.employmentHistory===`cleared`?`Cleared`:`Verifying...`}`);acceptedPill&&(acceptedPill.textContent=mockAppState.candidate?.offerStatus?.status===`rejected`?`Rejected`:`Accepted`)}if(e===`employee-dashboard`&&employeeAttendanceSummary){let metricBlocks=[...document.querySelectorAll(`.metric-card, .dashboard-metric, .stat-card`)],attendanceBlock=metricBlocks.find(block=>(block.textContent??``).includes(`Attendance`));if(attendanceBlock){let strong=attendanceBlock.querySelector(`strong, h3, .metric-value`);strong&&(strong.textContent=`${employeeAttendanceSummary.attendancePercentage}%`)}}if(e===`employee-leave`&&mockAppState.employee?.leave?.leaveBalance){let leaveCards=[...document.querySelectorAll(`.leave-card, .balance-card, .leave-balance`)];leaveCards.forEach(card=>{let typeText=card.textContent??``;mockAppState.employee.leave.leaveBalance.forEach(leave=>{if(typeText.includes(leave.leaveType)){let balanceElem=card.querySelector(`.balance, strong, .value`);balanceElem&&(balanceElem.textContent=String(leave.balance))}})})}if(e===`employee-payroll-portal`&&mockAppState.employee?.payroll?.payrollMetrics){let metricElems=[...document.querySelectorAll(`.payroll-metric, .metric-card, .stat-card`)];metricElems.forEach(elem=>{let text=elem.textContent??``;mockAppState.employee.payroll.payrollMetrics.forEach(metric=>{if(text.includes(metric.label)){let valueElem=elem.querySelector(`strong, .value, .metric-value`);valueElem&&(valueElem.textContent=metric.value)}})})}},[e,candidateBackgroundCheck,employeeAttendanceSummary,mockAppState.employee]);
class AppErrorBoundary extends l.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('HRMS portal render error', error)
    this.setState({ errorMessage: error?.message ?? 'Unknown render error' })
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' })
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="app-shell">
        <section className="hero-section" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div className="login-card" style={{ maxWidth: '560px', textAlign: 'center', padding: '32px' }}>
            <h2>Something went wrong on this screen</h2>
            <p>A page crashed while rendering. Resetting the saved portal step will bring you back safely.</p>
            {this.state.errorMessage ? (
              <p style={{ marginTop: '12px', color: '#b91c1c', fontSize: '13px' }}>{this.state.errorMessage}</p>
            ) : null}
            <button
              type="button"
              className="primary-btn compact-primary"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.localStorage.removeItem(p)
                  window.location.href = '/'
                }
              }}
            >
              Return to Dashboard
            </button>
          </div>
        </section>
      </main>
    )
  }
}

  // Data loading - API calls removed for now

function _profileAction(){return (0,f.jsx)(`div`,{className:`profile-chip-actions`,children:(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})})}
function _adminToggle(){return (0,f.jsx)(`button`,{type:`button`,className:`icon-chip admin-chip ${e===`employee-payroll-admin`?`active`:``}`,"aria-label":`Open payroll admin dashboard`,title:`Payroll admin`,onClick:()=>_setView(`employee-payroll-admin`),children:(0,f.jsxs)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,"aria-hidden":`true`,children:[(0,f.jsx)(`circle`,{cx:`8`,cy:`8`,r:`3`,stroke:`currentColor`,strokeWidth:`2.2`}),(0,f.jsx)(`circle`,{cx:`16`,cy:`8`,r:`3`,stroke:`currentColor`,strokeWidth:`2.2`}),(0,f.jsx)(`path`,{d:`M3.5 18.5c.45-3.15 2.25-5 4.5-5s4.05 1.85 4.5 5`,stroke:`currentColor`,strokeWidth:`2.2`,strokeLinecap:`round`}),(0,f.jsx)(`path`,{d:`M11.5 14.2c.85-.48 1.78-.72 2.8-.72 2.55 0 4.4 1.82 4.9 5.02`,stroke:`currentColor`,strokeWidth:`2.2`,strokeLinecap:`round`})]})})}let y=[{title:`Main`,items:[{label:`Dashboard`,view:`employee-payroll-portal`,icon:`dashboard`}]},{title:`Profile`,items:[{label:`Personal Info`,view:`employee-payroll-personal-info`,icon:`personal`},{label:`Employment Info`,view:`employee-payroll-employment-info`,icon:`employment`},{label:`Bank & KYC`,view:`employee-payroll-bank-kyc`,icon:`bank`}]},{title:`Payroll`,items:[{label:`Pay Slips`,view:`employee-payroll-payslips`,icon:`payslips`},{label:`Earnings & Arrears`,view:`employee-payroll-earnings`,icon:`earnings`},{label:`Loans & Advances`,view:`employee-payroll-loans`,icon:`loans`}]},{title:`Tax`,items:[{label:`Tax & Form 16`,view:`employee-payroll-tax-form16`,icon:`tax`},{label:`IT Declaration`,view:`employee-payroll-it-declaration`,icon:`declaration`}]},{title:`Claims`,items:[{label:`Reimbursements`,view:`employee-payroll-reimbursements`,icon:`reimbursements`}]},{title:`Benefits`,items:[{label:`Insurance`,view:`employee-payroll-insurance`,icon:`insurance`},{label:`Dependents`,view:`employee-payroll-dependents`,icon:`dependents`}]},{title:`Statutory`,items:[{label:`PF & Statutory`,view:`employee-payroll-statutory`,icon:`statutory`}]},{title:`Other`,items:[{label:`Exit & F&F`,view:`employee-payroll-exit-ff`,icon:`exit`},{label:`Settings & Help`,view:`employee-payroll-settings-help`,icon:`settings`}]}],b=[{id:`may-2024`,month:`May`,year:`2024`,period:`30 May 2024`,grossSalary:`Rs 1,20,000`,deductions:`Rs 35,000`,netPay:`Rs 85,000`,payDate:`30 May 2024`,status:`Paid`,fiscalYear:`FY 2024-25`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 50,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 25,000`},{label:`Allowances`,amount:`Rs 30,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 5,000`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 25,000`},{label:`Insurance Premium`,amount:`Rs 5,000`}]},{id:`apr-2024`,month:`Apr`,year:`2024`,period:`30 Apr 2024`,grossSalary:`Rs 1,20,000`,deductions:`Rs 34,500`,netPay:`Rs 85,500`,payDate:`30 Apr 2024`,status:`Paid`,fiscalYear:`FY 2024-25`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 50,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 25,000`},{label:`Allowances`,amount:`Rs 30,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 5,000`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 24,500`},{label:`Insurance Premium`,amount:`Rs 5,000`}]},{id:`mar-2024`,month:`Mar`,year:`2024`,period:`31 Mar 2024`,grossSalary:`Rs 1,20,000`,deductions:`Rs 35,200`,netPay:`Rs 84,800`,payDate:`31 Mar 2024`,status:`Paid`,fiscalYear:`FY 2024-25`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 50,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 25,000`},{label:`Allowances`,amount:`Rs 30,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 5,000`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 25,200`},{label:`Insurance Premium`,amount:`Rs 5,000`}]},{id:`feb-2024`,month:`Feb`,year:`2024`,period:`29 Feb 2024`,grossSalary:`Rs 1,20,000`,deductions:`Rs 35,000`,netPay:`Rs 85,000`,payDate:`29 Feb 2024`,status:`Paid`,fiscalYear:`FY 2024-25`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 50,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 25,000`},{label:`Allowances`,amount:`Rs 30,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 5,000`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 25,000`},{label:`Insurance Premium`,amount:`Rs 5,000`}]},{id:`jan-2024`,month:`Jan`,year:`2024`,period:`31 Jan 2024`,grossSalary:`Rs 1,20,000`,deductions:`Rs 34,800`,netPay:`Rs 85,200`,payDate:`31 Jan 2024`,status:`Paid`,fiscalYear:`FY 2024-25`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 50,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 25,000`},{label:`Allowances`,amount:`Rs 30,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 5,000`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 24,800`},{label:`Insurance Premium`,amount:`Rs 5,000`}]},{id:`dec-2023`,month:`Dec`,year:`2023`,period:`31 Dec 2023`,grossSalary:`Rs 1,20,000`,deductions:`Rs 35,000`,netPay:`Rs 85,000`,payDate:`31 Dec 2023`,status:`Paid`,fiscalYear:`FY 2023-24`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 50,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 25,000`},{label:`Allowances`,amount:`Rs 30,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 5,000`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 25,000`},{label:`Insurance Premium`,amount:`Rs 5,000`}]},{id:`nov-2023`,month:`Nov`,year:`2023`,period:`30 Nov 2023`,grossSalary:`Rs 1,15,000`,deductions:`Rs 33,500`,netPay:`Rs 81,500`,payDate:`30 Nov 2023`,status:`Paid`,fiscalYear:`FY 2023-24`,employee:displayName,employeeId:`EMP12345`,role:`Data Analyst`,earnings:[{label:`Basic Salary`,amount:`Rs 48,000`},{label:`House Rent Allowance (HRA)`,amount:`Rs 24,000`},{label:`Allowances`,amount:`Rs 28,000`},{label:`Bonus`,amount:`Rs 15,000`}],deductionsList:[{label:`Provident Fund (PF)`,amount:`Rs 4,500`},{label:`Tax Deducted at Source (TDS)`,amount:`Rs 24,000`},{label:`Insurance Premium`,amount:`Rs 5,000`}]}],x=b.find(e=>e.id===i)??b[0],ee=[{title:`Total One-time Earnings`,amount:`Rs 5,52,000`,note:`Total one-time earnings`,tag:`FY 24-25`,tone:`blue`,icon:`Rs `},{title:`Bonus`,amount:`Rs 3,50,000`,note:`Bonuses in FY 2024-25`,tag:`Bonus`,tone:`amber`,icon:`*`},{title:`Relocation Allowance`,amount:`Rs 1,20,000`,note:`Relocation allowance`,tag:`Relocation`,tone:`violet`,icon:``},{title:`Arrears Received`,amount:`Rs 22,000`,note:`Arrears received`,tag:`Arrears`,tone:`orange`,icon:``},{title:`LTA Claims`,amount:`Rs 60,000`,note:`LTA claims`,tag:`LTA`,tone:`mint`,icon:``}],S=[`All`,`Bonus`,`Relocation`,`Gratuity`,`Arrears`,`LTA`],C=[{id:`bonus-apr-2024`,title:`Performance Bonus`,subtitle:`Annual performance bonus`,date:`15 Apr 2024`,amount:`Rs 3,50,000`,taxImpact:`Taxable`,taxTone:`taxable`,type:`Bonus`,typeTone:`bonus`},{id:`relocation-may-2024`,title:`Relocation Allowance`,subtitle:`City transfer reimbursement`,date:`01 May 2024`,amount:`Rs 1,20,000`,taxImpact:`Exempt`,taxTone:`exempt`,type:`Relocation`,typeTone:`relocation`},{id:`arrears-jun-2024`,title:`Salary Arrears`,subtitle:`Revised salary backpay`,date:`10 Jun 2024`,amount:`Rs 22,000`,taxImpact:`Partial Tax`,taxTone:`partial`,type:`Arrears`,typeTone:`arrears`},{id:`lta-feb-2025`,title:`LTA Claim`,subtitle:`Leave travel allowance`,date:`20 Feb 2025`,amount:`Rs 60,000`,taxImpact:`Exempt`,taxTone:`exempt`,type:`LTA`,typeTone:`lta`}],te=C.find(e=>e.id===o)??C[0],ne=[{date:`Apr 2025`,oldCtc:`Rs 14.4L`,newCtc:`Rs 16.8L`,hike:`+16.7%`},{date:`Apr 2024`,oldCtc:`Rs 12.0L`,newCtc:`Rs 14.4L`,hike:`+20.0%`},{date:`Apr 2023`,oldCtc:`Rs 10.2L`,newCtc:`Rs 12.0L`,hike:`+17.6%`}],re=[{title:`Computer Purchase Loan`,amount:`Rs.50,000`,note:`Active loan`,tag:`Active`,tone:`blue`,icon:`L`},{title:`Outstanding Balance`,amount:`Rs.20,000`,note:`Outstanding balance`,tag:`Balance`,tone:`orange`,icon:`O`},{title:`Monthly EMI`,amount:`Rs.5,000`,note:`Monthly EMI`,tag:`Monthly`,tone:`violet`,icon:`M`},{title:`EMIs Paid`,amount:`6 / 10`,note:`EMIs paid`,tag:`60% Done`,tone:`mint`,icon:`P`,progress:60}],w={loanType:`Computer Purchase`,sanctionedDate:`01 Nov 2024`,totalAmount:`Rs.50,000`,outstanding:`Rs.20,000`,interestRate:`0% (Interest Free)`,tenure:`10 Months`,emisPaid:`6 / 10`,nextEmi:`Rs.5,000`,nextEmiDate:`Due 01 May 2025`,progress:60,totalRepaid:`Rs.30,000`,remaining:`Rs.20,000`},ie=[{month:`Nov 2024`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.45,000`,status:`Paid`,statusTone:`paid`,paidOn:`30 Nov 2024`},{month:`Dec 2024`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.40,000`,status:`Paid`,statusTone:`paid`,paidOn:`31 Dec 2024`},{month:`Jan 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.35,000`,status:`Paid`,statusTone:`paid`,paidOn:`31 Jan 2025`},{month:`Feb 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.30,000`,status:`Paid`,statusTone:`paid`,paidOn:`28 Feb 2025`},{month:`Mar 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.25,000`,status:`Paid`,statusTone:`paid`,paidOn:`31 Mar 2025`},{month:`Apr 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.20,000`,status:`Paid`,statusTone:`paid`,paidOn:`30 Apr 2025`},{month:`May 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.15,000`,status:`Upcoming`,statusTone:`upcoming`,paidOn:`Due 01 May 2025`,next:!0},{month:`Jun 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.10,000`,status:`Scheduled`,statusTone:`scheduled`,paidOn:`--`},{month:`Jul 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.5,000`,status:`Scheduled`,statusTone:`scheduled`,paidOn:`--`},{month:`Aug 2025`,emiAmount:`Rs.5,000`,principal:`Rs.5,000`,balance:`Rs.0 (Closed)`,status:`Scheduled`,statusTone:`scheduled`,paidOn:`--`}],ae=[{label:`FY 2024-25`,period:`Apr 2024 - Mar 2025`,latest:!0,status:`Ready`},{label:`FY 2023-24`,period:`Apr 2023 - Mar 2024`,latest:!1,status:`Ready`},{label:`FY 2022-23`,period:`Apr 2022 - Mar 2023`,latest:!1,status:`Ready`}],oe=[{title:`TDS Deducted YTD`,amount:`Rs 14,683`,note:`Apr 2025 deduction processed`,tag:`YTD FY 25`,tone:`blue`,icon:`Rs `},{title:`Projected Annual TDS`,amount:`Rs 1,72,000`,note:`Based on current salary & declarations`,tag:`Projected`,tone:`violet`,icon:`T`},{title:`Savings Declared`,amount:`Rs 1,50,000`,note:`80C & other deductions included`,tag:`Declared`,tone:`mint`,icon:`S`}],se=[{month:`April 2025`,payroll:`Payroll ID FY 2025-26`,grossSalary:`Rs 1,08,333`,note:`Gross earnings`,tdsDeducted:`Rs 14,683`,deductionNote:`Deducted this month`,cumulativeTds:`Rs 14,683`,latest:!0}],ce=[{title:`Old Tax Regime`,description:`Allows deductions u/s 80C, 80D, HRA, etc. Better if you have significant investments.`,estimatedTax:`Rs 1,72,000`,selected:!0,badge:`Currently Selected`},{title:`New Tax Regime`,description:`Lower slab rates, no deductions. Better for those with minimal investments.`,estimatedTax:`Rs 2,10,000`,selected:!1,badge:``}],le=[{title:`Section 80C`,tag:`Limit: Rs 1.5L`,declared:`Rs 1,42,400 declared`,progress:95,fields:[{label:`PPF / EPF`,value:`Rs  62,400`},{label:`ELSS Mutual Funds`,value:`Rs  50,000`},{label:`Life Insurance Premium`,value:`Rs  30,000`},{label:`Home Loan Principal`,value:`Rs  0`}]},{title:`Section 80D`,tag:`Health`,hint:`Limit: Rs 25,000 self + Rs 50,000 senior parent`,fields:[{label:`Self & Family Premium`,value:`Rs  18,000`},{label:`Parents Premium`,value:`Rs  0`},{label:`NPS 80CCD(1B)`,value:`Rs  0`}]},{title:`HRA & Home Loan`,tag:``,fields:[{label:`Monthly Rent Paid`,value:`Rs  25,000`},{label:`Landlord PAN *`,value:`ABCDE1234F`,help:`Required if rent > Rs 8,333/month`},{label:`Home Loan Interest (Sec 24b)`,value:`Rs  0`}]}],T=[{title:`Travel - Pune Client Visit`,id:`CLM-2025-0042`,period:`08-12 Apr 2025`,status:`In Review`,amount:`Rs 3,200`,progress:[{label:`Submitted`,done:!0},{label:`Finance`,done:!1},{label:`Paid`,done:!1}]},{title:`Internet Bill - March`,id:`CLM-2025-0038`,period:`10 Apr 2025`,status:`Paid`,claimed:`Rs 999`,approved:`Rs 999`,paidOn:`25 Apr 2025`,action:`Acknowledgement`,tone:`success`},{title:`Food Allowance - Feb`,id:`CLM-2025-0031`,period:`01 Mar 2025`,status:`Rejected`,claimed:`Rs 850`,reason:`Bill older than 60 days. Please resubmit with valid receipt.`,action:`Resubmit`,tone:`danger`}],E=[{text:`Claim CLM-2025-0042 submitted`,subtext:`Travel - Pune Client Visit`,time:`28 Apr 2025, 10:30 AM`,tone:`blue`},{text:`Claim CLM-2025-0042 under review`,subtext:`Travel - Pune Client Visit`,time:`28 Apr 2025, 11:15 AM`,tone:`slate`},{text:`Claim CLM-2025-0038 approved by finance`,subtext:`24 Apr 2025, 04:30 PM`,time:``,tone:`amber`},{text:`Claim CLM-2025-0038 paid`,subtext:`25 Apr 2025, 09:45 AM`,time:``,tone:`green`},{text:`Claim CLM-2025-0031 rejected`,subtext:`02 Mar 2025, 02:10 PM`,time:``,tone:`red`}],D=[{title:`Group Medical Cover`,provider:`Star Health`,status:`Active`,policyNo:`GH-2025-4821`,validity:`01 Apr 2025 - 31 Mar 2026`,bullets:[`Cashless at 9,000+ hospitals`,`Rs 5,00,000 family floater`],accent:`blue`,action:`E-Card`},{title:`Group Personal Accident`,provider:`Bajaj Allianz`,status:`Active`,policyNo:`GPA-2025-0417`,validity:`01 Apr 2025 - 31 Mar 2026`,bullets:[`24x7 worldwide coverage`,`Rs 30,00,000 accidental cover`],accent:`amber`,action:`Policy`},{title:`Group Term Life`,provider:`HDFC Life`,status:`Active`,policyNo:`GTL-2025-0417`,validity:`01 Apr 2025 - 31 Mar 2026`,bullets:[`Nominee: Priya Anand (Spouse)`,`Rs 10,00,000 life cover`],accent:`violet`,action:`Policy`}],ue=[{title:`Cover Upgrade`,badge:`+Rs1L`,cover:`Rs 10L`,premium:`Rs 3,200/year`},{title:`Cover Upgrade`,badge:`Most Popular`,cover:`Rs 15L`,premium:`Rs 5,400/year`,featured:!0,highlight:`+Rs10L`},{title:`Super Top-Up`,badge:`+Rs20L`,cover:`Rs 25L`,premium:`Rs 7,800/year`}],de=[{title:`Gym Reimbursement`,subtitle:`Rs 2,000 / month`,metaLeft:`Used`,metaLeftValue:`Rs 12,000 of Rs 24,000`,progress:50,metaRight:`Rs 12,000 remaining`,accent:`blue`,action:`Claim`},{title:`EAP Counselling`,subtitle:`6 free sessions / year`,metaLeft:`Sessions used`,metaLeftValue:`2 of 6`,progress:33,metaRight:`4 sessions remaining`,accent:`violet`,action:`Book`},{title:`Annual Health Checkup`,subtitle:`Free - Valid till 31 Dec 2025`,benefitLabel:`Benefit Available`,benefitText:`Consultation, blood tests, and screening included`,note:`Book before 31 Dec 2025`,accent:`green`,action:`Book Now`}],fe=[{label:`Total Dependents`,value:`3`,note:`Members`,accent:`blue`},{label:`Covered Under GMC`,value:`3`,note:`Active`,accent:`green`},{label:`Pending Approval`,value:`1`,note:`Request`,accent:`amber`}],pe=[{name:`Priya Anand`,relation:`Spouse`,dob:`12 Aug 1995`,gender:`Female`,coverage:`Covered under GMC`,accent:`pink`,tagTone:`violet`},{name:`Aarav Carter`,relation:`Son`,dob:`05 Jun 2020`,gender:`Male`,coverage:`Covered under GMC`,accent:`blue`,tagTone:`blue`},{name:`Ramesh Carter`,relation:`Father`,dob:`18 Mar 1965`,gender:`Male`,coverage:`Pending Approval`,accent:`amber`,tagTone:`amber`,pending:!0}],O={policy:`GMC Coverage`,provider:`Star Health`,policyNo:`GH-2025-4821`,members:`3 members`,covered:[{label:`Self`,status:`Primary`,tone:`slate`},{label:`Spouse`,status:`Active`,tone:`green`},{label:`Son`,status:`Active`,tone:`green`}]},k=[{label:`Rs 5L -> Rs 10L`,price:`Rs 3,200/yr`},{label:`Rs 5L + Rs 15L`,price:`Rs 5,400/yr`,featured:!0},{label:`Rs 5L + Rs 25L`,price:`Rs 7,800/yr`}],me={name:`Priya Anand`,relation:`Spouse`,linkedTo:`Group Term Life`},he=[{title:`Employee PF`,note:`12% of Basic`,monthly:`Rs 5,200`,annual:`Rs 62,400`,accent:`blue`},{title:`Employer PF`,note:`3.67% of Basic`,monthly:`Rs 1,600`,annual:`Rs 19,200`,accent:`green`},{title:`Employer EPS`,note:`8.33% of Basic`,monthly:`Rs 3,600`,annual:`Rs 43,200`,accent:`violet`}],ge=[`EPFO Member Portal`,`PF Withdrawal Guide`,`Form 19 (PF Claim)`],_e=[{title:`Notice Period`,note:`30 days - fully served`,amount:`Rs 0`,status:`Cleared`,tone:`green`,accent:`green`},{title:`Earned Leave Encashment`,note:`12 days pending encashment`,amount:`Rs 17,333`,status:`Pending`,tone:`amber`,accent:`amber`},{title:`Gratuity Payout`,note:`Based on 3 yrs 8 months of service`,amount:`Rs 2,46,154`,status:`Pending`,tone:`amber`,accent:`blue`},{title:`Outstanding Loan Recovery`,note:`Deductible from final settlement`,amount:`-Rs 15,000`,status:`Pending`,tone:`amber`,accent:`red`,negative:!0}],ve=[{title:`Experience Letter`,note:`Issued upon exit completion`,accent:`blue`},{title:`Relieving Letter`,note:`Generated after last working day`,accent:`green`},{title:`F&F Statement`,note:`Full & final settlement summary`,accent:`violet`}],ye=[{title:`Notification Preferences`,description:`Choose how you receive payroll, tax, and approval updates.`,items:[`Email alerts for payslips`,`SMS for claims & approvals`,`Push reminders for deadlines`],action:`Manage Notifications`},{title:`Security & Access`,description:`Control password, login activity, and device access.`,items:[`Last password update: 14 days ago`,`Two-factor authentication enabled`,`2 active signed-in devices`],action:`Security Settings`}],be=[{title:`Help Center`,description:`Browse payroll, tax, and benefits help articles.`,action:`Open Help Center`,accent:`blue`},{title:`Raise a Support Ticket`,description:`Report issues with payslips, claims, or statutory records.`,action:`Create Ticket`,accent:`green`},{title:`Contact HR Operations`,description:`Get help from HR for urgent payroll or exit queries.`,action:`Contact HR`,accent:`amber`}],xe=[{name:`Popular`,title:`Rs 5L + Rs 10L Top-Up`,subtitle:`+Rs5L Coverage`,coverage:`Rs 5 Lakhs`,totalCoverage:`Rs 10 Lakhs`,annualPremium:`Rs 3,200/yr`,payrollDeduction:`Rs 267/mo`,coverageFor:`Self + Family`,policyType:`Floater`,hospitals:`10,000+`},{name:`Recommended`,title:`Rs 5L + Rs 15L Top-Up`,subtitle:`+Rs10L Coverage`,coverage:`Rs 10 Lakhs`,totalCoverage:`Rs 15 Lakhs`,annualPremium:`Rs 5,400/yr`,payrollDeduction:`Rs 450/mo`,coverageFor:`Self + Family`,policyType:`Floater`,hospitals:`10,000+`,featured:!0},{name:`Best Value`,title:`Rs 5L + Rs 25L Super Top-Up`,subtitle:`+Rs20L Coverage`,coverage:`Rs 20 Lakhs`,totalCoverage:`Rs 25 Lakhs`,annualPremium:`Rs 7,800/yr`,payrollDeduction:`Rs 650/mo`,coverageFor:`Self + Family`,policyType:`Floater`,hospitals:`10,000+`}];function Se(e){switch(e){case`dashboard`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M3 9.2a1 1 0 0 1 .36-.77l5.75-4.8a1.35 1.35 0 0 1 1.78 0l5.75 4.8A1 1 0 0 1 17 9.2V16a1 1 0 0 1-1 1h-3.1v-4.3H7.1V17H4a1 1 0 0 1-1-1V9.2Z`})});case`personal`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M10 10.1a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2ZM4.2 16.5c.38-2.8 2.77-4.82 5.8-4.82s5.42 2.02 5.8 4.82A.85.85 0 0 1 14.96 17H5.04a.85.85 0 0 1-.84-.5Z`})});case`employment`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M7 4.2A1.2 1.2 0 0 1 8.2 3h3.6A1.2 1.2 0 0 1 13 4.2V5h2.7A2.3 2.3 0 0 1 18 7.3v6.4a2.3 2.3 0 0 1-2.3 2.3H4.3A2.3 2.3 0 0 1 2 13.7V7.3A2.3 2.3 0 0 1 4.3 5H7v-.8ZM8.4 5h3.2v-.6H8.4V5Zm-4.9 4h13v4.7a.8.8 0 0 1-.8.8H4.3a.8.8 0 0 1-.8-.8V9Zm5 1.1v1.2h3v-1.2h-3Z`})});case`bank`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M10.53 3.27 16.7 6.1a.65.65 0 0 1-.27 1.23H3.57A.65.65 0 0 1 3.3 6.1l6.17-2.83a1.3 1.3 0 0 1 1.06 0ZM4.2 8.6h2v5h-2v-5Zm3.8 0h2v5H8v-5Zm3.8 0h2v5h-2v-5ZM3.2 15.1h13.6v1.1a.8.8 0 0 1-.8.8H4a.8.8 0 0 1-.8-.8v-1.1Z`})});case`payslips`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M5 2.8h6.2L15 6.6v10.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Zm5.4 1.7v2.4h2.4l-2.4-2.4Zm-3.6 6.1h5.9v1.1H6.8v-1.1Zm0 2.7h6.5v1.1H6.8v-1.1Z`})});case`earnings`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M10.96 2.5c-.02.45-.02.9-.02 1.36 1.22.17 2.25.72 3.08 1.68l-1.4 1.07c-.56-.62-1.23-.96-2-.96-.98 0-1.62.45-1.62 1.08 0 .61.46.9 2 1.29 2.47.61 3.68 1.47 3.68 3.48 0 1.81-1.34 3.13-3.74 3.44V17.5H9.12V15c-1.61-.2-2.9-.97-3.82-2.26l1.54-1.1c.68.9 1.58 1.4 2.64 1.4 1.06 0 1.77-.45 1.77-1.18 0-.71-.47-1.03-2.2-1.48-2.33-.6-3.44-1.46-3.44-3.31 0-1.72 1.29-2.98 3.5-3.27V2.5h1.84Z`})});case`loans`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M7.2 6.2 9.7 3.7l1.06 1.06L9.54 6h3.66c2.65 0 4.8 2.15 4.8 4.8v.7h-1.5v-.7a3.3 3.3 0 0 0-3.3-3.3H9.54l1.22 1.24L9.7 9.8 7.2 7.3a.78.78 0 0 1 0-1.1ZM2 12.3h6.42l-1.22-1.24 1.06-1.06 2.5 2.5a.78.78 0 0 1 0 1.1l-2.5 2.5-1.06-1.06 1.22-1.24H2v-1.5Z`})});case`tax`:return(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:[(0,f.jsx)(`path`,{d:`M5 2.8h6.2L15 6.6v10.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Zm5.4 1.7v2.4h2.4l-2.4-2.4Zm-3.6 6.2h6.6v1.1H6.8v-1.1Zm0 2.6h4.2v1.1H6.8v-1.1Z`}),(0,f.jsx)(`path`,{d:`M13.2 12.8h2.2v1.1h-2.2V16h-1.2v-2.1H9.8v-1.1H12v-2.1h1.2v2.1Z`})]});case`declaration`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M2.8 5.6a1.4 1.4 0 0 1 1.4-1.4h3.2a1.4 1.4 0 0 1 1.4 1.4v3.2a1.4 1.4 0 0 1-1.4 1.4H4.2a1.4 1.4 0 0 1-1.4-1.4V5.6Zm8.4.1h6v1.3h-6V5.7Zm0 3.3h4.6v1.3h-4.6V9Zm-8.4 4.1a1.4 1.4 0 0 1 1.4-1.4h3.2a1.4 1.4 0 0 1 1.4 1.4v3.2a1.4 1.4 0 0 1-1.4 1.4H4.2a1.4 1.4 0 0 1-1.4-1.4v-3.2Zm8.4.1h6v1.3h-6v-1.3Zm0 3.3h4.6v1.3h-4.6v-1.3Z`})});case`reimbursements`:return(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:[(0,f.jsx)(`path`,{d:`M6 2.8h8A1.2 1.2 0 0 1 15.2 4v12A1.2 1.2 0 0 1 14 17.2H6A1.2 1.2 0 0 1 4.8 16V4A1.2 1.2 0 0 1 6 2.8Zm1.3 3.1h5.4V7H7.3V5.9Zm0 2.8h5.4v1.1H7.3V8.7Zm0 2.8h5.4v1.1H7.3v-1.1Zm0 2.8h5.4v1.1H7.3v-1.1Z`}),(0,f.jsx)(`path`,{d:`M4.1 5.4H3v9.1h1.1V5.4Zm12.9 0h-1.1v9.1H17V5.4Z`})]});case`insurance`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M10 2.4c1.8 1.4 3.88 2.22 6.22 2.48v4.53c0 3.92-2.44 6.35-6.22 8.16-3.78-1.81-6.22-4.24-6.22-8.16V4.88C6.12 4.62 8.2 3.8 10 2.4Zm0 4.2a2.9 2.9 0 0 0-2.9 2.9c0 2.22 2.9 4.77 2.9 4.77s2.9-2.55 2.9-4.77A2.9 2.9 0 0 0 10 6.6Z`})});case`dependents`:return(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:[(0,f.jsx)(`path`,{d:`M10 4.1 3 8.4v1.2h14V8.4L10 4.1Zm-5.8 6.8H2.8v1.3h14.4v-1.3h-1.4l1.2 3.7h-1.6l-.36-1.1H5.92l-.36 1.1H3l1.2-3.7Zm7.12 0H8.68l-.4 1.3h3.46l-.4-1.3Z`}),(0,f.jsx)(`circle`,{cx:`6.2`,cy:`9.2`,r:`1.1`}),(0,f.jsx)(`circle`,{cx:`10`,cy:`9.2`,r:`1.1`}),(0,f.jsx)(`circle`,{cx:`13.8`,cy:`9.2`,r:`1.1`})]});case`statutory`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M10.5 3.1 17 6.2v1H3v-1l6.5-3.1a1.2 1.2 0 0 1 1 0ZM4.3 8.7h1.8v5H4.3v-5Zm3.25 0h1.8v5h-1.8v-5Zm3.25 0h1.8v5h-1.8v-5Zm3.25 0h1.8v5h-1.8v-5ZM3 15.3h14v1.6H3v-1.6Z`})});case`exit`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M3 4.5A1.5 1.5 0 0 1 4.5 3H9v1.5H4.8a.3.3 0 0 0-.3.3v10.4c0 .16.14.3.3.3H9V17H4.5A1.5 1.5 0 0 1 3 15.5v-11ZM12.63 6.2l1.06-1.06 4.09 4.09-4.1 4.1-1.05-1.08 2.28-2.27H7.4V8.48h7.52L12.63 6.2Z`})});case`settings`:return(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`m10 2.7 1.17 1.02 1.56-.24.73 1.4 1.52.53-.07 1.55 1.04 1.15-1.04 1.15.07 1.55-1.52.53-.73 1.4-1.56-.24L10 15.3l-1.17-1.02-1.56.24-.73-1.4-1.52-.53.07-1.55L4.05 10l1.04-1.15-.07-1.55 1.52-.53.73-1.4 1.56.24L10 2.7Zm0 4.25A3.05 3.05 0 1 0 10 13a3.05 3.05 0 0 0 0-6.1Z`})});default:return null}}function Ce(e){return(0,f.jsxs)(`aside`,{className:`payroll-portal-sidebar`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-brand`,children:[(0,f.jsx)(`div`,{className:`payroll-portal-brand-mark`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 24 24`,fill:`none`,children:[(0,f.jsx)(`path`,{d:`m12 5.1 6.4 3.2L12 11.5 5.6 8.3 12 5.1Z`,fill:`currentColor`,opacity:`0.96`}),(0,f.jsx)(`path`,{d:`m6.6 11 5.4 2.7 5.4-2.7`,stroke:`currentColor`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`}),(0,f.jsx)(`path`,{d:`m6.6 14.6 5.4 2.7 5.4-2.7`,stroke:`currentColor`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`,opacity:`0.9`})]})}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Payroll Management`}),(0,f.jsx)(`span`,{children:`Employee Portal`})]})]}),y.map(n=>(0,f.jsxs)(`div`,{className:`payroll-portal-nav-section`,children:[(0,f.jsx)(`span`,{className:`payroll-portal-nav-title`,children:n.title}),n.items.map(n=>{let r=n.view===e;return(0,f.jsxs)(`button`,{type:`button`,className:`payroll-portal-nav-item ${r?`active`:``}`,onClick:n.view?()=>t(n.view):void 0,"aria-current":r?`page`:void 0,children:[(0,f.jsxs)(`span`,{className:`payroll-portal-nav-label`,children:[(0,f.jsx)(`span`,{className:`payroll-portal-nav-icon`,"aria-hidden":`true`,children:Se(n.icon)}),(0,f.jsx)(`span`,{children:n.label})]}),r?(0,f.jsx)(`span`,{className:`payroll-portal-nav-indicator`,"aria-hidden":`true`}):null]},n.label)})]},n.title)),(0,f.jsxs)(`div`,{className:`payroll-portal-profile`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>t('employee-dashboard'),children:`Exit`})]})]})]})}function we(){return(0,f.jsxs)(f.Fragment,{children:[(0,f.jsxs)(`div`,{className:`card-head`,children:[(0,f.jsxs)(`svg`,{className:`login-logo`,viewBox:`0 0 48 48`,width:`48`,height:`48`,"aria-hidden":`true`,children:[(0,f.jsxs)(`defs`,{children:[(0,f.jsxs)(`linearGradient`,{id:`loginBrandGradient`,x1:`0%`,y1:`0%`,x2:`100%`,y2:`100%`,children:[(0,f.jsx)(`stop`,{offset:`0%`,style:{stopColor:`#4c83ff`,stopOpacity:1}}),(0,f.jsx)(`stop`,{offset:`100%`,style:{stopColor:`#1f56da`,stopOpacity:1}})]}),(0,f.jsxs)(`linearGradient`,{id:`loginAccentGradient`,x1:`0%`,y1:`0%`,x2:`100%`,y2:`100%`,children:[(0,f.jsx)(`stop`,{offset:`0%`,style:{stopColor:`#ffffff`,stopOpacity:1}}),(0,f.jsx)(`stop`,{offset:`100%`,style:{stopColor:`#d9e6ff`,stopOpacity:1}})]})]}),(0,f.jsx)(`rect`,{x:`4`,y:`4`,width:`40`,height:`40`,rx:`12`,fill:`url(#loginBrandGradient)`}),(0,f.jsx)(`circle`,{cx:`24`,cy:`18.5`,r:`5.25`,fill:`url(#loginAccentGradient)`}),(0,f.jsx)(`path`,{d:`M15.5 32.5c1.6-4 4.85-6 8.5-6s6.9 2 8.5 6`,fill:`none`,stroke:`#fff`,strokeWidth:`3`,strokeLinecap:`round`}),(0,f.jsx)(`path`,{d:`M31.5 15.5h2.25a3.75 3.75 0 0 1 3.75 3.75v9.5a3.75 3.75 0 0 1-3.75 3.75H31.5`,fill:`none`,stroke:`#fff`,strokeWidth:`2.4`,strokeLinecap:`round`,strokeLinejoin:`round`,opacity:`0.92`}),(0,f.jsx)(`path`,{d:`M27.5 24h8`,fill:`none`,stroke:`#fff`,strokeWidth:`2.4`,strokeLinecap:`round`,opacity:`0.92`}),(0,f.jsx)(`path`,{d:`m33 21 3 3-3 3`,fill:`none`,stroke:`#fff`,strokeWidth:`2.4`,strokeLinecap:`round`,strokeLinejoin:`round`,opacity:`0.92`})]}),(0,f.jsx)(`div`,{children:(0,f.jsx)(`h1`,{children:`Login`})})]}),(0,f.jsxs)(`form`,{className:`login-form`,onSubmit:_,children:[(0,f.jsx)(`label`,{htmlFor:`identity-input`,children:`Email`}),(0,f.jsxs)(`div`,{className:`input-wrap`,children:[(0,f.jsx)(`span`,{className:`input-icon`,children:`@`}),(0,f.jsx)(`input`,{id:`identity-input`,name:`identity`,type:`email`,placeholder:`you@email.com`})]}),(0,f.jsx)(`p`,{className:`helper-text login-helper-text`,children:`Company email opens the employee workspace. Personal email opens the candidate portal.`}),(0,f.jsxs)(`div`,{className:`password-row`,children:[(0,f.jsx)(`label`,{htmlFor:`password-input`,children:`Password`}),(0,f.jsx)(`button`,{type:`button`,className:`text-link`,onClick:()=>t(`forgot`),children:`Forgot password?`})]}),(0,f.jsxs)(`div`,{className:`input-wrap password-input-wrap`,children:[(0,f.jsx)(`span`,{className:`input-icon`,children:`*`}),(0,f.jsx)(`input`,{id:`password-input`,name:`password`,type:n?`text`:`password`,placeholder:`Enter your password`}),(0,f.jsx)(`button`,{type:`button`,className:`password-toggle`,"aria-label":n?`Hide password`:`Show password`,onClick:()=>r(e=>!e),children:(0,f.jsxs)(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:[(0,f.jsx)(`path`,{d:`M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z`}),(0,f.jsx)(`circle`,{cx:`12`,cy:`12`,r:`3`}),n?(0,f.jsx)(`path`,{d:`M4 20 20 4`}):null]})})]}),(0,f.jsx)(`div`,{className:`form-meta`,children:(0,f.jsxs)(`label`,{className:`checkbox-row`,htmlFor:`keep-signed-in`,children:[(0,f.jsx)(`input`,{id:`keep-signed-in`,type:`checkbox`}),(0,f.jsx)(`span`,{children:`Keep me signed in`})]})}),(0,f.jsx)(`button`,{className:`primary-btn`,type:`submit`,children:`Sign In`}),(0,f.jsx)(`button`,{className:`secondary-btn`,type:`button`,onClick:()=>t(`signup`),children:`Sign up`})]}),(0,f.jsx)(`div`,{className:`separator`,children:(0,f.jsx)(`span`,{children:`Or sign in with`})}),(0,f.jsxs)(`button`,{className:`microsoft-btn`,type:`button`,children:[(0,f.jsxs)(`span`,{className:`microsoft-logo`,"aria-hidden":`true`,children:[(0,f.jsx)(`span`,{}),(0,f.jsx)(`span`,{}),(0,f.jsx)(`span`,{}),(0,f.jsx)(`span`,{})]}),(0,f.jsx)(`span`,{children:`Sign in with Microsoft`})]}),(0,f.jsxs)(`button`,{className:`microsoft-btn sso-btn`,type:`button`,children:[(0,f.jsx)(`span`,{className:`sso-logo`,"aria-hidden":`true`,children:`S`}),(0,f.jsx)(`span`,{children:`Sign in with SSO`})]})]})}function _candidateRegistrationScreen(){return(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(`div`,{className:`icon-badge`,children:`+`}),(0,f.jsxs)(`div`,{className:`signup-header`,children:[(0,f.jsx)(`h1`,{children:`Create Account`}),(0,f.jsx)(`p`,{children:`Join the workspace to continue`})]}),(0,f.jsxs)(`form`,{className:`login-form signup-form`,onSubmit:_,children:[(0,f.jsx)(`label`,{htmlFor:`signup-name`,children:`Full Name`}),(0,f.jsxs)(`div`,{className:`input-wrap`,children:[(0,f.jsx)(`span`,{className:`input-icon`,children:`U`}),(0,f.jsx)(`input`,{id:`signup-name`,name:`fullName`,type:`text`,placeholder:`Enter your full name`})]}),(0,f.jsx)(`label`,{htmlFor:`signup-email`,children:`Email Address`}),(0,f.jsxs)(`div`,{className:`input-wrap`,children:[(0,f.jsx)(`span`,{className:`input-icon`,children:`@`}),(0,f.jsx)(`input`,{id:`signup-email`,name:`identity`,type:`email`,placeholder:`your@email.com`})]}),(0,f.jsx)(`p`,{className:`helper-text signup-helper`,children:`Company email opens the employee workspace. Personal email opens the candidate portal.`}),(0,f.jsx)(`label`,{htmlFor:`signup-password`,children:`Password`}),(0,f.jsxs)(`div`,{className:`input-wrap password-input-wrap`,children:[(0,f.jsx)(`span`,{className:`input-icon`,children:`*`}),(0,f.jsx)(`input`,{id:`signup-password`,name:`password`,type:n?`text`:`password`,placeholder:`Create a password`}),(0,f.jsx)(`button`,{type:`button`,className:`password-toggle`,"aria-label":n?`Hide password`:`Show password`,onClick:()=>r(e=>!e),children:(0,f.jsxs)(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:[(0,f.jsx)(`path`,{d:`M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z`}),(0,f.jsx)(`circle`,{cx:`12`,cy:`12`,r:`3`}),n?(0,f.jsx)(`path`,{d:`M4 20 20 4`}):null]})})]}),(0,f.jsx)(`p`,{className:`helper-text signup-password-note`,children:`Use 8+ characters with a mix of letters, numbers & symbols`}),(0,f.jsxs)(`label`,{className:`checkbox-row signup-terms`,htmlFor:`signup-terms`,children:[(0,f.jsx)(`input`,{id:`signup-terms`,type:`checkbox`}),(0,f.jsxs)(`span`,{children:[`I agree to the `,(0,f.jsx)(`button`,{type:`button`,className:`footer-button signup-inline-link`,children:`Privacy Policy`}),` and `,(0,f.jsx)(`button`,{type:`button`,className:`footer-button signup-inline-link`,children:`Terms of Service`})]})]}),(0,f.jsxs)(`button`,{className:`primary-btn signup-submit`,type:`submit`,children:[`Create Account `,(0,f.jsx)(`span`,{children:`->`})]})]})]})}function Te(){return(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(`div`,{className:`forgot-top-icon`,children:`S`}),(0,f.jsxs)(`div`,{className:`forgot-header`,children:[(0,f.jsx)(`h1`,{children:`Forgot Password?`}),(0,f.jsx)(`p`,{children:`Enter your registered email address and we'll send you a secure link to reset your password.`})]}),(0,f.jsxs)(`form`,{className:`login-form forgot-form`,onSubmit:_,children:[(0,f.jsx)(`label`,{htmlFor:`forgot-email`,children:`Email Address`}),(0,f.jsxs)(`div`,{className:`input-wrap`,children:[(0,f.jsx)(`span`,{className:`input-icon`,children:`@`}),(0,f.jsx)(`input`,{id:`forgot-email`,type:`email`,placeholder:`you@yourcompany.com`})]}),(0,f.jsx)(`p`,{className:`helper-text`,children:`Use the email associated with your onboarding account.`}),(0,f.jsx)(`button`,{className:`primary-btn`,type:`submit`,children:`Send Reset Link`})]}),(0,f.jsx)(`div`,{className:`separator forgot-separator`,children:(0,f.jsx)(`span`,{children:`Or`})}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn forgot-back-btn`,onClick:()=>t(`login`),children:`Back to Login`}),(0,f.jsx)(`div`,{className:`info-box`,children:`For security, reset links expire after 30 minutes. If you don't receive an email, check your spam folder or contact IT support.`})]})}function Ee(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`A`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main`,children:[(0,f.jsxs)(`header`,{className:`employee-topbar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Welcome back, Sanjana`}),(0,f.jsx)(`p`,{children:`Here's what's happening today.`})]}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,children:`Mark Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,onClick:()=>t(`employee-leave`),children:`Apply Leave`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,onClick:()=>t(`employee-payroll`),children:`Payslip`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`EXIT / OFFBOARD`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),_profileAction(`S`)]})]}),(0,f.jsxs)(`section`,{className:`employee-stats-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-stat-card`,children:[(0,f.jsx)(`span`,{children:`Working Days`}),(0,f.jsxs)(`strong`,{children:[`21 `,(0,f.jsx)(`small`,{children:`/ 22`})]})]}),(0,f.jsxs)(`div`,{className:`employee-stat-card`,children:[(0,f.jsx)(`span`,{children:`WFH Days`}),(0,f.jsxs)(`strong`,{children:[`04 `,(0,f.jsx)(`small`,{children:`/ 05`})]})]}),(0,f.jsxs)(`div`,{className:`employee-stat-card danger`,children:[(0,f.jsx)(`span`,{children:`Absent Days`}),(0,f.jsx)(`strong`,{children:`01`})]})]}),(0,f.jsxs)(`section`,{className:`employee-dashboard-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Leave Balance`})}),(0,f.jsxs)(`div`,{className:`mini-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Annual`}),(0,f.jsx)(`strong`,{children:`8 / used`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Sick`}),(0,f.jsx)(`strong`,{children:`5 / used`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Casual`}),(0,f.jsx)(`strong`,{children:`3 / used`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Comp Off`}),(0,f.jsx)(`strong`,{children:`2 / used`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Performance`}),(0,f.jsx)(`span`,{className:`head-badge`,children:`Appraisal In Progress`})]}),(0,f.jsxs)(`div`,{className:`metric-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Core Responsibilities`}),(0,f.jsx)(`strong`,{children:`95%`}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill full`})})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Project Delivery`}),(0,f.jsx)(`strong`,{children:`92%`}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill employee-green`})})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Team Collaboration`}),(0,f.jsx)(`strong`,{children:`88%`}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill employee-orange`})})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Schedule`}),(0,f.jsx)(`a`,{href:`/`,children:`Calendar '`})]}),(0,f.jsxs)(`div`,{className:`schedule-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`10:00 AM - 11:30 AM`}),(0,f.jsx)(`strong`,{children:`Design Sync`}),(0,f.jsx)(`small`,{children:`Room B2`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`02:30 PM - 03:30 PM`}),(0,f.jsx)(`strong`,{children:`All Hands Meeting`}),(0,f.jsx)(`small`,{children:`Virtual (Zoom)`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card wide`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Training & Learning`}),(0,f.jsx)(`a`,{href:`/`,children:`View Catalog`})]}),(0,f.jsxs)(`div`,{className:`learning-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Data Security & Compliance`}),(0,f.jsx)(`span`,{children:`Mandatory  |  Due Apr 30`}),(0,f.jsx)(`em`,{children:`Progress 70%`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Leadership Essentials`}),(0,f.jsx)(`span`,{children:`Optional`}),(0,f.jsx)(`em`,{children:`Progress 30%`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Annual Code of Conduct`}),(0,f.jsx)(`span`,{children:`Mandatory  |  Due May 15`}),(0,f.jsx)(`em`,{children:`Progress 0%`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Announcements`}),(0,f.jsx)(`span`,{className:`task-status progress`,children:`5 new`})]}),(0,f.jsxs)(`ul`,{className:`announcement-list`,children:[(0,f.jsx)(`li`,{children:`Q2 Townhall Scheduled`}),(0,f.jsx)(`li`,{children:`New Health Benefits`}),(0,f.jsx)(`li`,{children:`Office Maintenance`})]})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`My Assets`}),(0,f.jsx)(`a`,{href:`/`,children:`View all '`})]}),(0,f.jsxs)(`div`,{className:`asset-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`MacBook Pro 14"`}),(0,f.jsx)(`em`,{children:`Active`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`iPhone 15 Pro`}),(0,f.jsx)(`em`,{children:`Active`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Access Card`}),(0,f.jsx)(`em`,{children:`Active`})]})]})]})]})]})]})})}function De(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main`,children:[(0,f.jsxs)(`header`,{className:`employee-profile-topbar`,children:[(0,f.jsxs)(`div`,{className:`profile-title-row`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,onClick:()=>t(`employee-dashboard`),children:``}),(0,f.jsx)(`h1`,{children:`My Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Upload Photo`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,children:`Edit Profile`})]})]}),(0,f.jsxs)(`section`,{className:`employee-profile-summary`,children:[(0,f.jsxs)(`div`,{className:`employee-profile-identity`,children:[(0,f.jsx)(`div`,{className:`employee-big-avatar`,children:`SJ`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`UI/UX Designer`}),(0,f.jsxs)(`div`,{className:`profile-inline-tags`,children:[(0,f.jsx)(`span`,{className:`task-status done`,children:`Active`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`EMP-8284-08`}),(0,f.jsx)(`span`,{className:`mini-pill current-pill`,children:`Full-Time`})]})]})]}),(0,f.jsxs)(`div`,{className:`profile-metrics`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`2y 8m`}),(0,f.jsx)(`span`,{children:`Tenure`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`95%`}),(0,f.jsx)(`span`,{children:`Performance`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`8`}),(0,f.jsx)(`span`,{children:`Leaves Left`})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-profile-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Employment Details`})}),(0,f.jsxs)(`div`,{className:`profile-info-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Joining Date`}),(0,f.jsx)(`strong`,{children:`Aug 15, 2022`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Designation`}),(0,f.jsx)(`strong`,{children:`Senior UI/UX Designer`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Employment Type`}),(0,f.jsx)(`strong`,{children:`Full-Time`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Work Location`}),(0,f.jsx)(`strong`,{children:`San Francisco, CA`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Design`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Employee ID`}),(0,f.jsx)(`strong`,{children:`EMP-8284-08`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Reporting Manager`})}),(0,f.jsxs)(`div`,{className:`manager-card`,children:[(0,f.jsx)(`div`,{className:`manager-avatar`,children:`SM`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sarah Mitchell`}),(0,f.jsx)(`p`,{children:`Product Manager`}),(0,f.jsx)(`small`,{children:`Available`})]})]}),(0,f.jsxs)(`div`,{className:`manager-contact-list`,children:[(0,f.jsx)(`div`,{children:`sarah.mitchell@leadinc.com`}),(0,f.jsx)(`div`,{children:`+1 (555) 987-6543`})]}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Send Message`})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Personal Information`})}),(0,f.jsxs)(`div`,{className:`profile-info-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Date of Birth`}),(0,f.jsx)(`strong`,{children:`October 12, 1990`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Gender`}),(0,f.jsx)(`strong`,{children:`Female`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Contact`}),(0,f.jsx)(`strong`,{children:`+1 (555) 123-4567`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Email`}),(0,f.jsx)(`strong`,{children:`sanjana@leadinc.com`})]}),(0,f.jsxs)(`div`,{className:`full-line`,children:[(0,f.jsx)(`span`,{children:`Address`}),(0,f.jsx)(`strong`,{children:`1240 Market St, Apt 4B, San Francisco, CA 94102`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Recent Activity`}),(0,f.jsx)(`a`,{href:`/`,children:`View all '`})]}),(0,f.jsxs)(`ul`,{className:`announcement-list`,children:[(0,f.jsx)(`li`,{children:`Profile information updated`}),(0,f.jsx)(`li`,{children:`Leave request approved`}),(0,f.jsx)(`li`,{children:`Training module assigned`}),(0,f.jsx)(`li`,{children:`Appraisal cycle initiated`})]})]})]})]})]})})}function Oe(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main`,children:[(0,f.jsxs)(`header`,{className:`employee-profile-topbar`,children:[(0,f.jsx)(`div`,{className:`profile-title-row`,children:(0,f.jsx)(`h1`,{children:`Attendance`})}),(0,f.jsx)(`div`,{className:`employee-top-actions`,children:(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`May 01 - May 31, 2024`})})]}),(0,f.jsxs)(`section`,{className:`attendance-grid-top`,children:[(0,f.jsxs)(`div`,{className:`employee-card attendance-status-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Today's Status`}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Present`})]}),(0,f.jsxs)(`div`,{className:`attendance-stats`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Login Time`}),(0,f.jsx)(`strong`,{children:`09:02 AM`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Logout Time`}),(0,f.jsx)(`strong`,{children:`06:15 PM`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Total Hours`}),(0,f.jsx)(`strong`,{children:`9h 13m`})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary full-width-btn`,children:`Mark Attendance`})]}),(0,f.jsxs)(`div`,{className:`employee-stat-card icon-stat`,children:[(0,f.jsx)(`span`,{children:`Total Working Days`}),(0,f.jsx)(`strong`,{children:`22`}),(0,f.jsx)(`em`,{children:`Total Working Days`})]}),(0,f.jsxs)(`div`,{className:`employee-stat-card icon-stat`,children:[(0,f.jsx)(`span`,{children:`Present Days`}),(0,f.jsx)(`strong`,{children:`18`}),(0,f.jsx)(`em`,{children:`Present Days`})]}),(0,f.jsxs)(`div`,{className:`employee-stat-card icon-stat`,children:[(0,f.jsx)(`span`,{children:`Leave Days`}),(0,f.jsx)(`strong`,{children:`2`}),(0,f.jsx)(`em`,{children:`Leave Days`})]}),(0,f.jsxs)(`div`,{className:`employee-stat-card icon-stat`,children:[(0,f.jsx)(`span`,{children:`WFH Days`}),(0,f.jsx)(`strong`,{children:`3`}),(0,f.jsx)(`em`,{children:`WFH Days`})]})]}),(0,f.jsxs)(`section`,{className:`attendance-layout`,children:[(0,f.jsxs)(`div`,{className:`employee-card attendance-calendar-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`May 2024`}),(0,f.jsxs)(`div`,{className:`calendar-switches`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Today`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Month`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`List`})]})]}),(0,f.jsxs)(`div`,{className:`calendar-grid`,children:[(0,f.jsx)(`span`,{children:`Sun`}),(0,f.jsx)(`span`,{children:`Mon`}),(0,f.jsx)(`span`,{children:`Tue`}),(0,f.jsx)(`span`,{children:`Wed`}),(0,f.jsx)(`span`,{children:`Thu`}),(0,f.jsx)(`span`,{children:`Fri`}),(0,f.jsx)(`span`,{children:`Sat`}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked green`,children:(0,f.jsx)(`small`,{children:`1`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked green`,children:(0,f.jsx)(`small`,{children:`2`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked orange`,children:(0,f.jsx)(`small`,{children:`3`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day`,children:(0,f.jsx)(`small`,{children:`4`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day`,children:(0,f.jsx)(`small`,{children:`5`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked green`,children:(0,f.jsx)(`small`,{children:`6`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked green`,children:(0,f.jsx)(`small`,{children:`7`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked red`,children:(0,f.jsx)(`small`,{children:`8`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked purple`,children:(0,f.jsx)(`small`,{children:`9`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked purple`,children:(0,f.jsx)(`small`,{children:`10`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day`,children:(0,f.jsx)(`small`,{children:`11`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day`,children:(0,f.jsx)(`small`,{children:`12`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked green`,children:(0,f.jsx)(`small`,{children:`13`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked orange`,children:(0,f.jsx)(`small`,{children:`14`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day active marked green`,children:(0,f.jsx)(`small`,{children:`15`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day marked gray`,children:(0,f.jsx)(`small`,{children:`16`})}),(0,f.jsx)(`button`,{type:`button`,className:`calendar-day`,children:(0,f.jsx)(`small`,{children:`17`})})]})]}),(0,f.jsxs)(`div`,{className:`employee-card day-details-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Day Details`})}),(0,f.jsxs)(`div`,{className:`day-detail-content`,children:[(0,f.jsx)(`span`,{children:`Wednesday`}),(0,f.jsx)(`strong`,{children:`May 15, 2024`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Login`}),(0,f.jsx)(`strong`,{children:`09:00 AM`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Logout`}),(0,f.jsx)(`strong`,{children:`06:05 PM`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Total Hours`}),(0,f.jsx)(`strong`,{children:`9h 05m`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Status`}),(0,f.jsx)(`strong`,{className:`status-good`,children:`On Time`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Remarks`}),(0,f.jsx)(`strong`,{children:`Regular working day, Completed Q2 sprint tasks.`})]})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card attendance-log-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Attendance Log`}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Filter`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Export`})]})]}),(0,f.jsxs)(`div`,{className:`attendance-table`,children:[(0,f.jsxs)(`div`,{className:`attendance-row header`,children:[(0,f.jsx)(`span`,{children:`Date`}),(0,f.jsx)(`span`,{children:`Login Time`}),(0,f.jsx)(`span`,{children:`Logout Time`}),(0,f.jsx)(`span`,{children:`Total Hours`}),(0,f.jsx)(`span`,{children:`Status`}),(0,f.jsx)(`span`,{children:`Remarks`})]}),(0,f.jsxs)(`div`,{className:`attendance-row`,children:[(0,f.jsx)(`span`,{children:`May 15, 2024`}),(0,f.jsx)(`span`,{children:`09:00 AM`}),(0,f.jsx)(`span`,{children:`06:05 PM`}),(0,f.jsx)(`span`,{children:`9h 05m`}),(0,f.jsx)(`span`,{className:`status-good`,children:`On Time`}),(0,f.jsx)(`span`,{children:`-`})]})]})]})]})]})})}function ke(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main`,children:[(0,f.jsxs)(`header`,{className:`employee-profile-topbar`,children:[(0,f.jsx)(`div`,{className:`profile-title-row`,children:(0,f.jsx)(`h1`,{children:`Calendar`})}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`<`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`May 12 - May 18, 2024`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`>`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Today`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Filters`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),_profileAction(`S`)]})]}),(0,f.jsxs)(`section`,{className:`calendar-page-layout`,children:[(0,f.jsxs)(`div`,{className:`employee-card calendar-board-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsxs)(`div`,{className:`calendar-mode-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Day`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn active-tab`,children:`Week`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Month`})]}),(0,f.jsxs)(`div`,{className:`calendar-legend`,children:[(0,f.jsx)(`span`,{className:`dot meeting`}),` Meetings`,(0,f.jsx)(`span`,{className:`dot holiday`}),` Holidays`,(0,f.jsx)(`span`,{className:`dot leave`}),` Leaves`,(0,f.jsx)(`span`,{className:`dot attendance`}),` Attendance`]})]}),(0,f.jsxs)(`div`,{className:`week-grid`,children:[(0,f.jsxs)(`div`,{className:`time-column`,children:[(0,f.jsx)(`span`,{children:`All Day`}),(0,f.jsx)(`span`,{children:`8 AM`}),(0,f.jsx)(`span`,{children:`9 AM`}),(0,f.jsx)(`span`,{children:`10 AM`}),(0,f.jsx)(`span`,{children:`11 AM`}),(0,f.jsx)(`span`,{children:`12 PM`}),(0,f.jsx)(`span`,{children:`1 PM`}),(0,f.jsx)(`span`,{children:`2 PM`}),(0,f.jsx)(`span`,{children:`3 PM`})]}),(0,f.jsxs)(`div`,{className:`week-days`,children:[(0,f.jsxs)(`div`,{className:`week-day`,children:[(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Mon`}),`13`]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`8:00 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Sprint Planning`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`6 participants`})]}),(0,f.jsxs)(`div`,{className:`event orange`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`11:00 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Finish Wireframes`})]})]}),(0,f.jsxs)(`div`,{className:`week-day`,children:[(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Tue`}),`14`]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`9:00 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Team Standup`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`8 participants`})]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`1:00 PM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Client Call`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`3 participants`})]})]}),(0,f.jsxs)(`div`,{className:`week-day active`,children:[(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Wed`}),`15`]}),(0,f.jsx)(`div`,{className:`event green`,children:(0,f.jsx)(`span`,{className:`event-title`,children:`Buddha Purnima`})}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`9:00 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`1:1 with Manager`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`2 participants`})]}),(0,f.jsxs)(`div`,{className:`event purple`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`10:00 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Attendance In`})]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`1:30 PM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`HR Sync`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`4 participants`})]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`3:00 PM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Q2 Review`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`10 participants`})]})]}),(0,f.jsxs)(`div`,{className:`week-day`,children:[(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Thu`}),`16`]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`10:00 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Product Sync`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`7 participants`})]}),(0,f.jsxs)(`div`,{className:`event orange`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`2:30 PM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Update Docs`})]})]}),(0,f.jsxs)(`div`,{className:`week-day`,children:[(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Fri`}),`17`]}),(0,f.jsx)(`div`,{className:`event yellow`,children:(0,f.jsx)(`span`,{className:`event-title`,children:`Sarah on Leave`})}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`9:30 AM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Design Review`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`4 participants`})]}),(0,f.jsxs)(`div`,{className:`event blue`,children:[(0,f.jsx)(`span`,{className:`event-time`,children:`3:00 PM`}),(0,f.jsx)(`span`,{className:`event-title`,children:`Retro Meeting`}),(0,f.jsx)(`span`,{className:`event-meta`,children:`7 participants`})]})]}),(0,f.jsx)(`div`,{className:`week-day`,children:(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Sat`}),`18`]})}),(0,f.jsx)(`div`,{className:`week-day`,children:(0,f.jsxs)(`strong`,{children:[(0,f.jsx)(`span`,{children:`Sun`}),`19`]})})]})]})]}),(0,f.jsxs)(`div`,{className:`calendar-side-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card mini-month-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`May 2024`}),(0,f.jsxs)(`div`,{className:`mini-month-nav`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`<`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`>`})]})]}),(0,f.jsxs)(`div`,{className:`mini-month-grid`,children:[(0,f.jsx)(`span`,{children:`S`}),(0,f.jsx)(`span`,{children:`M`}),(0,f.jsx)(`span`,{children:`T`}),(0,f.jsx)(`span`,{children:`W`}),(0,f.jsx)(`span`,{children:`T`}),(0,f.jsx)(`span`,{children:`F`}),(0,f.jsx)(`span`,{children:`S`}),(0,f.jsx)(`button`,{type:`button`,className:`muted`,children:`28`}),(0,f.jsx)(`button`,{type:`button`,className:`muted`,children:`29`}),(0,f.jsx)(`button`,{type:`button`,className:`muted`,children:`30`}),(0,f.jsx)(`button`,{type:`button`,children:`1`}),(0,f.jsx)(`button`,{type:`button`,children:`2`}),(0,f.jsx)(`button`,{type:`button`,children:`3`}),(0,f.jsx)(`button`,{type:`button`,children:`4`}),(0,f.jsx)(`button`,{type:`button`,children:`5`}),(0,f.jsx)(`button`,{type:`button`,children:`6`}),(0,f.jsx)(`button`,{type:`button`,children:`7`}),(0,f.jsx)(`button`,{type:`button`,children:`8`}),(0,f.jsx)(`button`,{type:`button`,children:`9`}),(0,f.jsx)(`button`,{type:`button`,children:`10`}),(0,f.jsx)(`button`,{type:`button`,children:`11`}),(0,f.jsx)(`button`,{type:`button`,children:`12`}),(0,f.jsx)(`button`,{type:`button`,children:`13`}),(0,f.jsx)(`button`,{type:`button`,children:`14`}),(0,f.jsx)(`button`,{type:`button`,className:`active`,children:`15`}),(0,f.jsx)(`button`,{type:`button`,children:`16`}),(0,f.jsx)(`button`,{type:`button`,children:`17`}),(0,f.jsx)(`button`,{type:`button`,children:`18`})]})]}),(0,f.jsxs)(`div`,{className:`employee-card agenda-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Wednesday, May 15`}),(0,f.jsx)(`p`,{children:`3 events scheduled`})]}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Today`})]}),(0,f.jsxs)(`div`,{className:`agenda-list`,children:[(0,f.jsxs)(`div`,{className:`agenda-item`,children:[(0,f.jsxs)(`div`,{className:`agenda-item-head`,children:[(0,f.jsx)(`strong`,{children:`1:1 with Manager`}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Meeting`})]}),(0,f.jsx)(`span`,{children:`9:00 AM - 9:45 AM`}),(0,f.jsx)(`small`,{children:`2 participants`})]}),(0,f.jsxs)(`div`,{className:`agenda-item`,children:[(0,f.jsxs)(`div`,{className:`agenda-item-head`,children:[(0,f.jsx)(`strong`,{children:`HR Sync`}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Meeting`})]}),(0,f.jsx)(`span`,{children:`1:30 PM - 2:00 PM`}),(0,f.jsx)(`small`,{children:`4 participants`})]}),(0,f.jsxs)(`div`,{className:`agenda-item`,children:[(0,f.jsxs)(`div`,{className:`agenda-item-head`,children:[(0,f.jsx)(`strong`,{children:`Q2 Review`}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Meeting`})]}),(0,f.jsx)(`span`,{children:`3:00 PM - 4:30 PM`}),(0,f.jsx)(`small`,{children:`10 participants`})]})]}),(0,f.jsxs)(`div`,{className:`agenda-meta`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Leave Status`}),(0,f.jsx)(`strong`,{children:`No Leave`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Attendance`}),(0,f.jsx)(`strong`,{className:`status-good`,children:`Present`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Holiday`}),(0,f.jsx)(`strong`,{children:`Buddha Purnima`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Notes`}),(0,f.jsx)(`strong`,{children:`Q2 review day. Sync with manager before the all-hands.`})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn full-width-btn`,children:`Add New Event`})]})]})]})]})]})})}function Ae(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main`,children:[(0,f.jsxs)(`header`,{className:`employee-profile-topbar leave-page-topbar`,children:[(0,f.jsxs)(`div`,{className:`leave-page-title`,children:[(0,f.jsx)(`h1`,{children:`Leave Management`}),(0,f.jsx)(`p`,{children:`Manage your leave balance, requests, and weekly schedule.`})]}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip manager-view-chip`,"aria-label":`Manager view`,title:`Manager view`,onClick:()=>t(`employee-leave-approvals`),children:(0,f.jsxs)(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`2.5`}),(0,f.jsx)(`circle`,{cx:`15.5`,cy:`8`,r:`2`}),(0,f.jsx)(`path`,{d:`M5.5 16.5c.6-2 2.3-3.2 4.5-3.2 2.1 0 3.8 1.2 4.4 3.2`}),(0,f.jsx)(`path`,{d:`M14 14.2c1.4.2 2.5 1 3 2.3`})]})}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`<`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`May 12 - May 18, 2024`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`>`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn active-tab`,children:`Today`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),_profileAction(`S`)]})]}),(0,f.jsxs)(`section`,{className:`leave-page-layout`,children:[(0,f.jsxs)(`div`,{className:`employee-card leave-board-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head leave-board-head`,children:[(0,f.jsxs)(`div`,{className:`leave-view-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn active-tab`,children:`Week View`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,onClick:()=>t(`employee-time-sheet`),children:`Time Sheet`})]}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Filters`})]}),(0,f.jsxs)(`div`,{className:`leave-board-grid`,children:[(0,f.jsx)(`div`,{className:`leave-board-header category`,children:`Category`}),(0,f.jsxs)(`div`,{className:`leave-board-header`,children:[(0,f.jsx)(`span`,{children:`Mon`}),(0,f.jsx)(`strong`,{children:`12`})]}),(0,f.jsxs)(`div`,{className:`leave-board-header`,children:[(0,f.jsx)(`span`,{children:`Tue`}),(0,f.jsx)(`strong`,{children:`13`})]}),(0,f.jsxs)(`div`,{className:`leave-board-header`,children:[(0,f.jsx)(`span`,{children:`Wed`}),(0,f.jsx)(`strong`,{children:`14`})]}),(0,f.jsxs)(`div`,{className:`leave-board-header active`,children:[(0,f.jsx)(`span`,{children:`Thu`}),(0,f.jsx)(`strong`,{children:`15`})]}),(0,f.jsxs)(`div`,{className:`leave-board-header`,children:[(0,f.jsx)(`span`,{children:`Fri`}),(0,f.jsx)(`strong`,{children:`16`})]}),(0,f.jsxs)(`div`,{className:`leave-board-header`,children:[(0,f.jsx)(`span`,{children:`Sat`}),(0,f.jsx)(`strong`,{children:`17`})]}),(0,f.jsxs)(`div`,{className:`leave-board-header`,children:[(0,f.jsx)(`span`,{children:`Sun`}),(0,f.jsx)(`strong`,{children:`18`})]}),(0,f.jsx)(`div`,{className:`leave-board-label blue`,children:`Project Tasks`}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill blue`,children:`Mobile app design`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill blue`,children:`Design QA`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill blue`,children:`Dashboard review`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill blue`,children:`Integration`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-label orange`,children:`Misc Tasks`}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill orange`,children:`Team meeting`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill orange`,children:`Documentation`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill orange`,children:`Bug fixing`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill orange`,children:`Report update`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-label yellow`,children:`Leaves`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill yellow`,children:`Casual Leave (CL)`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill yellow`,children:`CL cont.`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-label purple`,children:`Comp-Off`}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill purple`,children:`Comp-off day`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-label cyan`,children:`Overtime`}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill cyan`,children:`OT day`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill cyan`,children:`1h 30m`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`,children:(0,f.jsx)(`div`,{className:`leave-pill mint`,children:`45m`})}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`}),(0,f.jsx)(`div`,{className:`leave-board-cell`})]}),(0,f.jsxs)(`div`,{className:`leave-legend`,children:[(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`i`,{className:`leave-swatch blue`}),` Project Tasks`]}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`i`,{className:`leave-swatch orange`}),` Misc Tasks`]}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`i`,{className:`leave-swatch yellow`}),` Leaves`]}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`i`,{className:`leave-swatch purple`}),` Comp-Off`]}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`i`,{className:`leave-swatch cyan`}),` OT Day`]}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`i`,{className:`leave-swatch mint`}),` OT Pre-Shift`]})]}),(0,f.jsxs)(`div`,{className:`leave-summary-row`,children:[(0,f.jsxs)(`div`,{className:`leave-summary-card`,children:[(0,f.jsx)(`span`,{children:`42h 15m`}),(0,f.jsx)(`strong`,{children:`Total Work Hours`}),(0,f.jsx)(`small`,{children:`This Week`})]}),(0,f.jsxs)(`div`,{className:`leave-summary-card`,children:[(0,f.jsx)(`span`,{children:`9h 15m`}),(0,f.jsx)(`strong`,{children:`Overtime Hours`}),(0,f.jsx)(`small`,{children:`This Week`})]}),(0,f.jsxs)(`div`,{className:`leave-summary-card`,children:[(0,f.jsx)(`span`,{children:`2 Days`}),(0,f.jsx)(`strong`,{children:`Leave Days`}),(0,f.jsx)(`small`,{children:`This Week`})]}),(0,f.jsxs)(`div`,{className:`leave-summary-card`,children:[(0,f.jsx)(`span`,{children:`1 Day`}),(0,f.jsx)(`strong`,{children:`Comp-Off`}),(0,f.jsx)(`small`,{children:`This Week`})]})]})]}),(0,f.jsxs)(`div`,{className:`leave-side-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card leave-balance-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Leave Balance`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`FY 2024`})]}),(0,f.jsxs)(`div`,{className:`leave-balance-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsxs)(`div`,{className:`leave-balance-row`,children:[(0,f.jsx)(`span`,{children:`Casual Leave`}),(0,f.jsx)(`strong`,{children:`8 / 12`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill leave-cl`})})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsxs)(`div`,{className:`leave-balance-row`,children:[(0,f.jsx)(`span`,{children:`Sick Leave`}),(0,f.jsx)(`strong`,{children:`6 / 12`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill leave-sl`})})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsxs)(`div`,{className:`leave-balance-row`,children:[(0,f.jsx)(`span`,{children:`Annual Leave`}),(0,f.jsx)(`strong`,{children:`10 / 15`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill leave-al`})})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsxs)(`div`,{className:`leave-balance-row`,children:[(0,f.jsx)(`span`,{children:`Comp-Off`}),(0,f.jsx)(`strong`,{children:`3 / 5`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill leave-co`})})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card leave-form-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Apply Leave`})}),(0,f.jsxs)(`div`,{className:`leave-form`,children:[(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Leave Type`}),(0,f.jsxs)(`select`,{defaultValue:`Select leave type`,children:[(0,f.jsx)(`option`,{children:`Select leave type`}),(0,f.jsx)(`option`,{children:`Casual Leave`}),(0,f.jsx)(`option`,{children:`Sick Leave`}),(0,f.jsx)(`option`,{children:`Annual Leave`}),(0,f.jsx)(`option`,{children:`Comp-Off`})]})]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`From Date`}),(0,f.jsx)(`input`,{type:`text`,defaultValue:`May 15, 2024`})]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`To Date`}),(0,f.jsx)(`input`,{type:`text`,defaultValue:`May 16, 2024`})]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Reason`}),(0,f.jsx)(`textarea`,{rows:`4`,placeholder:`Enter reason for leave...`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,children:`Apply Leave`})]})]}),(0,f.jsxs)(`div`,{className:`employee-card upcoming-leave-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Upcoming Leaves`}),(0,f.jsx)(`a`,{href:`/`,children:`View all`})]}),(0,f.jsxs)(`div`,{className:`upcoming-leave-item`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Casual Leave`}),(0,f.jsx)(`span`,{children:`May 15 - May 16, 2024`})]}),(0,f.jsx)(`em`,{children:`Approved`})]})]})]})]})]})]})})}function je(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`||e===`employee-leave-approvals`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main manager-approvals-page`,children:[(0,f.jsxs)(`header`,{className:`employee-profile-topbar leave-page-topbar manager-approvals-topbar`,children:[(0,f.jsxs)(`div`,{className:`leave-page-title`,children:[(0,f.jsx)(`span`,{className:`mini-pill`,children:`Manager View`}),(0,f.jsx)(`h1`,{children:`Leave Approvals`}),(0,f.jsx)(`p`,{children:`Review and approve leave requests from your team.`})]}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip manager-view-chip active`,"aria-label":`Back to leave management`,title:`Back to leave management`,onClick:()=>t(`employee-leave`),children:(0,f.jsxs)(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`2.5`}),(0,f.jsx)(`circle`,{cx:`15.5`,cy:`8`,r:`2`}),(0,f.jsx)(`path`,{d:`M5.5 16.5c.6-2 2.3-3.2 4.5-3.2 2.1 0 3.8 1.2 4.4 3.2`}),(0,f.jsx)(`path`,{d:`M14 14.2c1.4.2 2.5 1 3 2.3`})]})}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`May 12 - May 18, 2024`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Manager View`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),_profileAction(`A`)]})]}),(0,f.jsxs)(`section`,{className:`manager-approvals-overview`,children:[(0,f.jsxs)(`div`,{className:`manager-metric-card pending`,children:[(0,f.jsx)(`div`,{className:`manager-metric-icon`,children:`!`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`5`}),(0,f.jsx)(`span`,{children:`Pending Requests`}),(0,f.jsx)(`small`,{children:`Requests waiting for approval`})]})]}),(0,f.jsxs)(`div`,{className:`manager-metric-card approved`,children:[(0,f.jsx)(`div`,{className:`manager-metric-icon`,children:`OK`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`12`}),(0,f.jsx)(`span`,{children:`Approved This Week`}),(0,f.jsx)(`small`,{children:`Requests approved this week`})]})]}),(0,f.jsxs)(`div`,{className:`manager-metric-card rejected`,children:[(0,f.jsx)(`div`,{className:`manager-metric-icon`,children:`-`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`3`}),(0,f.jsx)(`span`,{children:`Rejected This Week`}),(0,f.jsx)(`small`,{children:`Requests rejected this week`})]})]})]}),(0,f.jsxs)(`section`,{className:`manager-approvals-layout`,children:[(0,f.jsxs)(`div`,{className:`employee-card manager-request-board`,children:[(0,f.jsx)(`div`,{className:`employee-card-head manager-request-head`,children:(0,f.jsxs)(`div`,{className:`leave-view-tabs manager-status-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn active-tab`,children:`Pending`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Approved`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Rejected`})]})}),(0,f.jsxs)(`div`,{className:`manager-filter-row`,children:[(0,f.jsxs)(`label`,{className:`manager-search-field`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`,children:` | `}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search by employee name...`})]}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Leave Type`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Date Range`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Department`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Filters`})]}),(0,f.jsxs)(`div`,{className:`manager-request-table`,children:[(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Employee`}),(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Leave Type`}),(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Date Range`}),(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Days`}),(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Reason`}),(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Status`}),(0,f.jsx)(`div`,{className:`manager-request-header`,children:`Actions`}),(0,f.jsxs)(`div`,{className:`manager-request-row active`,children:[(0,f.jsxs)(`div`,{className:`manager-person-cell`,children:[(0,f.jsx)(`div`,{className:`manager-avatar avatar-sarah`,children:`SJ`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sarah Johnson`}),(0,f.jsx)(`span`,{children:`UI/UX Designer`})]})]}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`CL`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`May 15 - 16`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`2 days`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`Family function`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:(0,f.jsx)(`span`,{className:`task-status progress`,children:`Pending`})}),(0,f.jsxs)(`div`,{className:`manager-request-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`request-action approve`,children:`OK`}),(0,f.jsx)(`button`,{type:`button`,className:`request-action reject`,children:`-`}),(0,f.jsx)(`button`,{type:`button`,className:`request-action more`,children:`-`})]})]}),(0,f.jsxs)(`div`,{className:`manager-request-row`,children:[(0,f.jsxs)(`div`,{className:`manager-person-cell`,children:[(0,f.jsx)(`div`,{className:`manager-avatar avatar-michael`,children:`MB`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Michael Brown`}),(0,f.jsx)(`span`,{children:`Frontend Developer`})]})]}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`AL`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`May 20 - 22`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`3 days`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`Fever and cold`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:(0,f.jsx)(`span`,{className:`task-status progress`,children:`Pending`})}),(0,f.jsxs)(`div`,{className:`manager-request-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`request-action approve`,children:`OK`}),(0,f.jsx)(`button`,{type:`button`,className:`request-action reject`,children:`-`}),(0,f.jsx)(`button`,{type:`button`,className:`request-action more`,children:`-`})]})]}),(0,f.jsxs)(`div`,{className:`manager-request-row`,children:[(0,f.jsxs)(`div`,{className:`manager-person-cell`,children:[(0,f.jsx)(`div`,{className:`manager-avatar avatar-emily`,children:`ED`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Emily Davis`}),(0,f.jsx)(`span`,{children:`Product Manager`})]})]}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`SL`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`May 27 - 29`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`3 days`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:`Personal work`}),(0,f.jsx)(`div`,{className:`manager-request-cell`,children:(0,f.jsx)(`span`,{className:`task-status progress`,children:`Pending`})}),(0,f.jsxs)(`div`,{className:`manager-request-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`request-action approve`,children:`OK`}),(0,f.jsx)(`button`,{type:`button`,className:`request-action reject`,children:`-`}),(0,f.jsx)(`button`,{type:`button`,className:`request-action more`,children:`-`})]})]})]})]}),(0,f.jsxs)(`aside`,{className:`employee-card manager-detail-panel`,children:[(0,f.jsxs)(`div`,{className:`manager-detail-head`,children:[(0,f.jsx)(`strong`,{children:`Leave Request Details`}),(0,f.jsx)(`button`,{type:`button`,className:`manager-detail-close`,onClick:()=>t(`employee-leave`),children:`-`})]}),(0,f.jsxs)(`div`,{className:`manager-detail-profile`,children:[(0,f.jsx)(`div`,{className:`manager-avatar avatar-sarah large`,children:`SJ`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sarah Johnson`}),(0,f.jsx)(`span`,{children:`UI/UX Designer`})]})]}),(0,f.jsxs)(`div`,{className:`manager-detail-card`,children:[(0,f.jsxs)(`div`,{className:`manager-detail-row`,children:[(0,f.jsx)(`span`,{children:`Leave Type`}),(0,f.jsx)(`strong`,{children:`Casual Leave (CL)`})]}),(0,f.jsxs)(`div`,{className:`manager-detail-row`,children:[(0,f.jsx)(`span`,{children:`Duration`}),(0,f.jsx)(`strong`,{children:`May 15 - May 16, 2024`})]}),(0,f.jsxs)(`div`,{className:`manager-detail-row`,children:[(0,f.jsx)(`span`,{children:`Total Days`}),(0,f.jsx)(`strong`,{children:`2 Days`})]}),(0,f.jsxs)(`div`,{className:`manager-detail-row`,children:[(0,f.jsx)(`span`,{children:`Available Balance`}),(0,f.jsx)(`strong`,{className:`manager-detail-link`,children:`8 / 12 Days`})]})]}),(0,f.jsxs)(`div`,{className:`manager-detail-section`,children:[(0,f.jsx)(`label`,{children:`Reason`}),(0,f.jsx)(`div`,{className:`manager-note-box`,children:`Family function and travel scheduled outside the city.`})]}),(0,f.jsxs)(`div`,{className:`manager-detail-section`,children:[(0,f.jsx)(`label`,{children:`Previous History`}),(0,f.jsxs)(`div`,{className:`manager-history-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Apr 10 - 11`}),(0,f.jsx)(`span`,{children:`Casual Leave (CL)  |  Approved`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Feb 5`}),(0,f.jsx)(`span`,{children:`Sick Leave (SL)  |  Approved`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Jan 12`}),(0,f.jsx)(`span`,{children:`Comp-Off (CO)  |  Approved`})]})]})]}),(0,f.jsxs)(`div`,{className:`manager-detail-section`,children:[(0,f.jsx)(`label`,{htmlFor:`manager-comment`,children:`Comment`}),(0,f.jsx)(`textarea`,{id:`manager-comment`,rows:`4`,placeholder:`Add comment (optional)`})]}),(0,f.jsxs)(`div`,{className:`manager-detail-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn manager-reject-btn`,children:`Reject`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary manager-approve-btn`,children:`Approve`})]})]})]})]})]})})}function Me(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`||e===`employee-leave-approvals`||e===`employee-time-sheet`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsxs)(`div`,{className:`leave-subnav`,children:[(0,f.jsx)(`button`,{type:`button`,className:`leave-subnav-item ${e===`employee-leave`?`active`:``}`,onClick:()=>t(`employee-leave`),children:`Leave Overview`}),(0,f.jsx)(`button`,{type:`button`,className:`leave-subnav-item`,children:`My Leaves`}),(0,f.jsx)(`button`,{type:`button`,className:`leave-subnav-item ${e===`employee-time-sheet`?`active`:``}`,onClick:()=>t(`employee-time-sheet`),children:`Time Sheet`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main time-sheet-page`,children:[(0,f.jsxs)(`header`,{className:`employee-profile-topbar time-sheet-topbar`,children:[(0,f.jsxs)(`div`,{className:`leave-page-title`,children:[(0,f.jsx)(`h1`,{children:`Time Sheet`}),(0,f.jsx)(`p`,{children:`Log your work hours and submit your time sheet.`})]}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`May 1 - May 15, 2024`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn active-tab`,children:`Today`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),_profileAction(`A`)]})]}),(0,f.jsxs)(`section`,{className:`time-sheet-tab-row`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,onClick:()=>t(`employee-leave`),children:`Week View`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn active-tab`,children:`Time Sheet`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`New`})]}),(0,f.jsxs)(`section`,{className:`time-sheet-layout`,children:[(0,f.jsxs)(`div`,{className:`time-sheet-main-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card time-entry-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Add Time Sheet Entry`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary add-entry-btn`,children:`+ Add Entry`})]}),(0,f.jsxs)(`div`,{className:`time-sheet-form-grid`,children:[(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Date`}),(0,f.jsx)(`input`,{type:`text`,defaultValue:`May 15, 2024`})]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Project/Task`}),(0,f.jsxs)(`select`,{defaultValue:`Select Task`,children:[(0,f.jsx)(`option`,{children:`Select Task`}),(0,f.jsx)(`option`,{children:`Dashboard Design`}),(0,f.jsx)(`option`,{children:`Bug Fixing`}),(0,f.jsx)(`option`,{children:`Client Review`})]})]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Hours`}),(0,f.jsx)(`input`,{type:`text`,defaultValue:`0h 00m`})]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Type`}),(0,f.jsxs)(`select`,{defaultValue:`Billable`,children:[(0,f.jsx)(`option`,{children:`Billable`}),(0,f.jsx)(`option`,{children:`Internal`}),(0,f.jsx)(`option`,{children:`Support`})]})]})]}),(0,f.jsxs)(`div`,{className:`time-sheet-description`,children:[(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`span`,{children:`Description`}),(0,f.jsx)(`textarea`,{rows:`4`,placeholder:`What did you work on?`})]}),(0,f.jsx)(`small`,{children:`0/200`})]}),(0,f.jsx)(`div`,{className:`time-sheet-actions`,children:(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary save-entry-btn`,children:`Save Entry`})})]}),(0,f.jsxs)(`div`,{className:`employee-card time-history-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Time Sheet History`}),(0,f.jsx)(`span`,{className:`time-history-note`,children:`Last 3 Months Only`})]}),(0,f.jsxs)(`div`,{className:`time-history-table`,children:[(0,f.jsx)(`div`,{className:`time-history-header`,children:`Period`}),(0,f.jsx)(`div`,{className:`time-history-header`,children:`Submitted On`}),(0,f.jsx)(`div`,{className:`time-history-header`,children:`Total Hours`}),(0,f.jsx)(`div`,{className:`time-history-header`,children:`Status`}),(0,f.jsx)(`div`,{className:`time-history-header`,children:`Action`}),(0,f.jsxs)(`div`,{className:`time-history-row`,children:[(0,f.jsx)(`div`,{className:`time-history-cell`,children:`May 16 - May 31, 2024`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:`May 25, 2024`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:`72h 00m`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:(0,f.jsx)(`span`,{className:`task-status done`,children:`Submitted & Approved`})}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`})})]}),(0,f.jsxs)(`div`,{className:`time-history-row`,children:[(0,f.jsx)(`div`,{className:`time-history-cell`,children:`May 1 - May 15, 2024`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:`May 15, 2024`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:`80h 00m`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:(0,f.jsx)(`span`,{className:`task-status done`,children:`Submitted & Approved`})}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`})})]}),(0,f.jsxs)(`div`,{className:`time-history-row`,children:[(0,f.jsx)(`div`,{className:`time-history-cell`,children:`Apr 16 - Apr 30, 2024`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:`Apr 25, 2024`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:`74h 30m`}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:(0,f.jsx)(`span`,{className:`task-status done`,children:`Submitted & Approved`})}),(0,f.jsx)(`div`,{className:`time-history-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`})})]})]}),(0,f.jsx)(`div`,{className:`time-history-footnote`,children:`Only the last 3 months of time sheets are stored.`})]})]}),(0,f.jsxs)(`aside`,{className:`time-sheet-side-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card recent-activity-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Recent Activity`})}),(0,f.jsxs)(`div`,{className:`recent-activity-box`,children:[(0,f.jsx)(`span`,{children:`Last Time Sheet Submitted`}),(0,f.jsx)(`strong`,{children:`May 15, 2024`}),(0,f.jsx)(`p`,{children:`For May 1 - May 15, 2024`}),(0,f.jsxs)(`div`,{className:`recent-activity-footer`,children:[(0,f.jsx)(`span`,{className:`task-status done`,children:`Submitted & Approved`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View Details`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card submission-schedule-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Submission Schedule`})}),(0,f.jsx)(`p`,{className:`submission-copy`,children:`Submit your time sheet twice every month to ensure timely processing of payroll.`}),(0,f.jsxs)(`div`,{className:`submission-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`1st - 15th of every month`}),(0,f.jsx)(`span`,{children:`Due on the 15th`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`16th - End of every month`}),(0,f.jsx)(`span`,{children:`Due on the 25th`})]})]})]})]})]})]})]})})}function Ne(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`employee-shell`,children:[(0,f.jsxs)(`aside`,{className:`employee-sidebar`,children:[(0,f.jsxs)(`div`,{className:`employee-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark employee-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Main`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-dashboard`?`active`:``}`,onClick:()=>t(`employee-dashboard`),children:`Dashboard`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-profile`?`active`:``}`,onClick:()=>t(`employee-profile`),children:`Profile`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Workforce`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-attendance`?`active`:``}`,onClick:()=>t(`employee-attendance`),children:`Attendance`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-calendar`?`active`:``}`,onClick:()=>t(`employee-calendar`),children:`Calendar`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge ${e===`employee-leave`||e===`employee-leave-approvals`||e===`employee-time-sheet`?`active`:``}`,onClick:()=>t(`employee-leave`),children:[`Leave`,(0,f.jsx)(`span`,{children:`3`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-payroll`?`active`:``}`,onClick:()=>t(`employee-payroll`),children:`Payroll`})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Growth`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Appraisals`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Training`,(0,f.jsx)(`span`,{children:`2`})]})]}),(0,f.jsxs)(`div`,{className:`employee-nav-section`,children:[(0,f.jsx)(`span`,{className:`employee-nav-title`,children:`Company`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Announcements`,(0,f.jsx)(`span`,{children:`5`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item ${e===`employee-assets`?`active`:``}`,onClick:()=>t(`employee-assets`),children:`Assets`}),(0,f.jsxs)(`button`,{type:`button`,className:`employee-nav-item with-badge`,children:[`Help Desk`,(0,f.jsx)(`span`,{children:`1`})]}),(0,f.jsx)(`button`,{type:`button`,className:`employee-nav-item`,children:`Team`})]}),(0,f.jsxs)(`div`,{className:`employee-profile-card`,children:[(0,f.jsx)(`div`,{className:`employee-profile-avatar`,children:`S`}),(0,f.jsxs)(`div`,{className:`employee-profile-meta`,children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`button`,{type:`button`,className:`employee-inline-logout`,onClick:()=>v(),children:`Logout`})]})]})]}),(0,f.jsxs)(`main`,{className:`employee-main payroll-page`,children:[(0,f.jsxs)(`div`,{className:`payroll-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`,children:` | `}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`employee-top-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),_profileAction(`A`)]})]}),(0,f.jsxs)(`header`,{className:`employee-topbar payroll-topbar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Payroll Dashboard`}),(0,f.jsx)(`p`,{children:`Welcome back, Alex! Here's your financial overview.`})]}),(0,f.jsx)(`div`,{className:`employee-top-actions`,children:(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`employee-payroll-portal`),children:`Open Payroll Portal`})})]}),(0,f.jsxs)(`section`,{className:`payroll-overview-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card payroll-metric-card`,children:[(0,f.jsx)(`div`,{className:`payroll-metric-icon blue`,children:`P`}),(0,f.jsx)(`span`,{children:`Net Pay (This Month)`}),(0,f.jsx)(`strong`,{children:`Rs 85,000`}),(0,f.jsx)(`small`,{children:`Credited on May 30, 2024`})]}),(0,f.jsxs)(`div`,{className:`employee-card payroll-metric-card`,children:[(0,f.jsx)(`div`,{className:`payroll-metric-icon dark`,children:`B`}),(0,f.jsx)(`span`,{children:`Annual CTC`}),(0,f.jsx)(`strong`,{children:`Rs 16,20,000`}),(0,f.jsx)(`small`,{children:`View CTC Breakup`})]}),(0,f.jsxs)(`div`,{className:`employee-card payroll-metric-card`,children:[(0,f.jsx)(`div`,{className:`payroll-metric-icon orange`,children:`C`}),(0,f.jsx)(`span`,{children:`Pending Claims`}),(0,f.jsx)(`strong`,{children:`Rs 12,750`}),(0,f.jsx)(`small`,{children:`2 claims pending approval`})]}),(0,f.jsxs)(`div`,{className:`employee-card payroll-metric-card`,children:[(0,f.jsx)(`div`,{className:`payroll-metric-icon purple`,children:`T`}),(0,f.jsx)(`span`,{children:`TDS (FY 2024-25)`}),(0,f.jsx)(`strong`,{children:`Rs 1,08,600`}),(0,f.jsx)(`small`,{children:`View Tax Summary`})]})]}),(0,f.jsxs)(`section`,{className:`payroll-content-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card payroll-actions-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Quick Actions`})}),(0,f.jsxs)(`div`,{className:`payroll-actions-grid`,children:[(0,f.jsxs)(`button`,{type:`button`,className:`payroll-action-tile`,children:[(0,f.jsx)(`span`,{className:`payroll-action-icon`,children:`"`}),(0,f.jsx)(`strong`,{children:`Download Payslip`})]}),(0,f.jsxs)(`button`,{type:`button`,className:`payroll-action-tile`,children:[(0,f.jsx)(`span`,{className:`payroll-action-icon`,children:`$`}),(0,f.jsx)(`strong`,{children:`Raise Claim`})]}),(0,f.jsxs)(`button`,{type:`button`,className:`payroll-action-tile`,children:[(0,f.jsx)(`span`,{className:`payroll-action-icon`,children:`F`}),(0,f.jsx)(`strong`,{children:`Get Form 16`})]}),(0,f.jsxs)(`button`,{type:`button`,className:`payroll-action-tile`,children:[(0,f.jsx)(`span`,{className:`payroll-action-icon`,children:`I`}),(0,f.jsx)(`strong`,{children:`Insurance`})]}),(0,f.jsxs)(`button`,{type:`button`,className:`payroll-action-tile`,children:[(0,f.jsx)(`span`,{className:`payroll-action-icon`,children:`K`}),(0,f.jsx)(`strong`,{children:`KYC Update`})]}),(0,f.jsxs)(`button`,{type:`button`,className:`payroll-action-tile`,children:[(0,f.jsx)(`span`,{className:`payroll-action-icon`,children:`PF`}),(0,f.jsx)(`strong`,{children:`PF Details`})]})]})]}),(0,f.jsx)(`div`,{className:`payroll-recent-column`,children:(0,f.jsxs)(`div`,{className:`payroll-recent-card`,children:[(0,f.jsxs)(`div`,{className:`payroll-recent-head`,children:[(0,f.jsx)(`strong`,{children:`Recent Activity`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View All`})]}),(0,f.jsxs)(`div`,{className:`payroll-activity-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`May 2024 Payslip Generated`}),(0,f.jsx)(`span`,{children:`2 hours ago`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Claim #CLM-2024-015 Approved`}),(0,f.jsx)(`span`,{children:`1 day ago`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Form 16 Available`}),(0,f.jsx)(`span`,{children:`3 days ago`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`KYC Document Verified`}),(0,f.jsx)(`span`,{children:`5 days ago`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`CTC Updated`}),(0,f.jsx)(`span`,{children:`1 week ago`})]})]})]})})]})]})]})})}function Pe(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-portal`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),_adminToggle(),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsxs)(`header`,{className:`payroll-portal-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Good morning, Sanjana!`}),(0,f.jsx)(`p`,{children:`Here's what's happening with your payroll this month.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`May 2025`})]}),(0,f.jsxs)(`section`,{className:`payroll-portal-summary-row`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-mini-card`,children:[(0,f.jsx)(`div`,{className:`payroll-metric-icon blue`,children:`Rs `}),(0,f.jsx)(`span`,{children:`Take Home Salary`}),(0,f.jsx)(`strong`,{children:`Rs 78,450`}),(0,f.jsx)(`small`,{children:`+5.2% vs Apr 2025`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-mini-card`,children:[(0,f.jsx)(`div`,{className:`payroll-metric-icon green`,children:`R`}),(0,f.jsx)(`span`,{children:`Reimbursements`}),(0,f.jsx)(`strong`,{children:`Rs 8,500`}),(0,f.jsx)(`small`,{children:`+12.5% vs Apr 2025`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-banner`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Action Required`}),(0,f.jsx)(`strong`,{children:`IT Declaration Deadline`}),(0,f.jsx)(`p`,{children:`Submit your investment proof by 31 May 2025 to avoid excess tax deduction.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn payroll-submit-btn`,children:`Submit Now`})]})]}),(0,f.jsxs)(`section`,{className:`payroll-portal-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card salary-overview-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Salary Overview`}),(0,f.jsx)(`p`,{className:`payroll-card-caption`,children:`Take Home Salary - Jan to May 2025`})]}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`2025`})]}),(0,f.jsxs)(`div`,{className:`salary-chart`,children:[(0,f.jsx)(`div`,{className:`salary-bar jan`}),(0,f.jsx)(`div`,{className:`salary-bar feb`}),(0,f.jsx)(`div`,{className:`salary-bar mar`}),(0,f.jsx)(`div`,{className:`salary-bar apr`}),(0,f.jsx)(`div`,{className:`salary-bar may`})]}),(0,f.jsxs)(`div`,{className:`salary-chart-labels`,children:[(0,f.jsx)(`span`,{children:`Jan`}),(0,f.jsx)(`span`,{children:`Feb`}),(0,f.jsx)(`span`,{children:`Mar`}),(0,f.jsx)(`span`,{children:`Apr`}),(0,f.jsx)(`span`,{children:`May`})]})]}),(0,f.jsxs)(`div`,{className:`employee-card recent-payslip-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Recent Pay Slip`}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Paid`})]}),(0,f.jsx)(`div`,{className:`recent-payslip-amount`,children:`Rs 78,450`}),(0,f.jsx)(`p`,{className:`payroll-card-caption`,children:`Net Pay - May 2025`}),(0,f.jsxs)(`div`,{className:`recent-payslip-meta`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Payment Date`}),(0,f.jsx)(`strong`,{children:`31 May 2025`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Bank Account`}),(0,f.jsx)(`strong`,{children:`XXXX XXXX 1234`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Pay Period`}),(0,f.jsx)(`strong`,{children:`1 - 31 May 2025`})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary full-width-btn`,onClick:()=>t(`employee-payroll-payslips`),children:`Download Payslip`})]}),(0,f.jsxs)(`div`,{className:`employee-card payroll-portal-actions-card`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Quick Actions`})}),(0,f.jsxs)(`div`,{className:`payroll-portal-quick-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`payroll-portal-quick-item`,onClick:()=>t(`employee-payroll-payslips`),children:`Download Pay Slip`}),(0,f.jsx)(`button`,{type:`button`,className:`payroll-portal-quick-item`,children:`Apply Reimbursement`}),(0,f.jsx)(`button`,{type:`button`,className:`payroll-portal-quick-item`,onClick:()=>t(`employee-payroll-personal-info`),children:`Update Personal Info`}),(0,f.jsx)(`button`,{type:`button`,className:`payroll-portal-quick-item`,children:`View Form 16`})]})]}),(0,f.jsxs)(`div`,{className:`employee-card payroll-announcements-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Important Announcements`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View All`})]}),(0,f.jsxs)(`div`,{className:`payroll-announcement-list`,children:[(0,f.jsxs)(`div`,{className:`blue`,children:[(0,f.jsx)(`strong`,{children:`Scheduled Maintenance`}),(0,f.jsx)(`p`,{children:`System will be down for maintenance on 25 May 2025, 2-4 AM.`})]}),(0,f.jsxs)(`div`,{className:`yellow`,children:[(0,f.jsx)(`strong`,{children:`Policy Update - Work From Home`}),(0,f.jsx)(`p`,{children:`New WFH policy effective 1 June 2025. Max 8 WFH days/month.`})]}),(0,f.jsxs)(`div`,{className:`purple`,children:[(0,f.jsx)(`strong`,{children:`Investment Declaration Deadline`}),(0,f.jsx)(`p`,{children:`Submit your investment proofs by 31 May 2025 to avoid higher TDS deduction.`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card payroll-leave-balance-card`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Leave Balance`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,onClick:()=>t(`employee-leave`),children:`Apply Leave`})]}),(0,f.jsxs)(`div`,{className:`payroll-leave-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`8`}),(0,f.jsx)(`span`,{children:`Casual Leave`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`12`}),(0,f.jsx)(`span`,{children:`Sick Leave`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`15`}),(0,f.jsx)(`span`,{children:`Annual Leave`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`3`}),(0,f.jsx)(`span`,{children:`Comp Off`})]})]}),(0,f.jsxs)(`div`,{className:`payroll-total-leave`,children:[(0,f.jsx)(`span`,{children:`Total Available`}),(0,f.jsx)(`strong`,{children:`38 days`})]})]})]})]})]})})}function Fe(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-payslips`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`,children:` | `}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Payroll / Pay Slips`}),(0,f.jsx)(`header`,{className:`payroll-portal-header payslip-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Pay Slips`}),(0,f.jsx)(`p`,{children:`View and download your salary slips across months and financial years.`})]})}),(0,f.jsxs)(`section`,{className:`payslip-filter-bar`,children:[(0,f.jsxs)(`button`,{type:`button`,className:`payslip-filter-chip`,children:[(0,f.jsx)(`span`,{className:`payslip-filter-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`rect`,{x:`3.5`,y:`4`,width:`13`,height:`12`,rx:`2.2`,stroke:`currentColor`,strokeWidth:`1.5`}),(0,f.jsx)(`path`,{d:`M6.5 2.8v2.4M13.5 2.8v2.4M3.5 8h13`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinecap:`round`})]})}),`FY 2024-25`]}),(0,f.jsxs)(`button`,{type:`button`,className:`payslip-filter-chip`,children:[(0,f.jsx)(`span`,{className:`payslip-filter-icon`,"aria-hidden":`true`,children:(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:(0,f.jsx)(`path`,{d:`M4 6h12M4 10h8M4 14h10`,stroke:`currentColor`,strokeWidth:`1.7`,strokeLinecap:`round`})})}),`All Months`]}),(0,f.jsxs)(`label`,{className:`payslip-search-mini`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search by month...`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary payslip-download-btn`,children:`Download Latest Payslip`})]}),(0,f.jsxs)(`section`,{className:`payslip-layout`,children:[(0,f.jsxs)(`div`,{className:`employee-card payslip-history-card`,children:[(0,f.jsxs)(`div`,{className:`payslip-history-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Payslip History`}),(0,f.jsxs)(`p`,{children:[b.length,` records found for `,x.fiscalYear]})]}),(0,f.jsx)(`span`,{className:`payslip-head-badge`,children:`7 Payslips`})]}),(0,f.jsx)(`div`,{className:`payslip-table-wrap`,children:(0,f.jsxs)(`table`,{className:`payslip-table`,children:[(0,f.jsx)(`thead`,{children:(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`th`,{children:`Month`}),(0,f.jsx)(`th`,{children:`Gross Salary`}),(0,f.jsx)(`th`,{children:`Deductions`}),(0,f.jsx)(`th`,{children:`Net Pay`}),(0,f.jsx)(`th`,{children:`Pay Date`}),(0,f.jsx)(`th`,{children:`Status`}),(0,f.jsx)(`th`,{children:`Action`})]})}),(0,f.jsx)(`tbody`,{children:b.map(e=>(0,f.jsxs)(`tr`,{className:e.id===x.id?`selected`:``,children:[(0,f.jsx)(`td`,{children:(0,f.jsxs)(`button`,{type:`button`,className:`payslip-month-button`,onClick:()=>a(e.id),children:[(0,f.jsx)(`span`,{className:`payslip-month-icon`,"aria-hidden":`true`,children:(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M5 2.8h6.2L15 6.6v10.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Zm5.4 1.7v2.4h2.4l-2.4-2.4Z`})})}),(0,f.jsxs)(`span`,{children:[(0,f.jsxs)(`strong`,{children:[e.month,` `,e.year]}),(0,f.jsx)(`small`,{children:e.fiscalYear})]})]})}),(0,f.jsx)(`td`,{children:e.grossSalary}),(0,f.jsx)(`td`,{className:`amount-negative`,children:e.deductions}),(0,f.jsx)(`td`,{className:`amount-positive`,children:e.netPay}),(0,f.jsx)(`td`,{children:e.payDate}),(0,f.jsx)(`td`,{children:(0,f.jsxs)(`span`,{className:`payslip-status-pill`,children:[(0,f.jsx)(`span`,{className:`status-dot-mini`,"aria-hidden":`true`}),e.status]})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`button`,{type:`button`,className:`payslip-view-btn`,onClick:()=>a(e.id),children:`View`})})]},e.id))})]})})]}),(0,f.jsxs)(`aside`,{className:`employee-card payslip-detail-card`,children:[(0,f.jsxs)(`div`,{className:`payslip-detail-top`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsxs)(`div`,{className:`payslip-detail-tags`,children:[(0,f.jsxs)(`span`,{className:`payslip-period-tag`,children:[x.month,` `,x.year]}),(0,f.jsxs)(`span`,{className:`payslip-paid-tag`,children:[(0,f.jsx)(`span`,{className:`status-dot-mini`,"aria-hidden":`true`}),x.status]})]}),(0,f.jsxs)(`p`,{children:[`Pay Date: `,x.period]})]}),(0,f.jsx)(`button`,{type:`button`,className:`payslip-doc-chip`,"aria-label":`Payslip file`,children:(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M5 2.8h6.2L15 6.6v10.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Zm5.4 1.7v2.4h2.4l-2.4-2.4Zm-3.6 6.1h5.9v1.1H6.8v-1.1Zm0 2.7h4.4v1.1H6.8v-1.1Z`})})})]}),(0,f.jsxs)(`div`,{className:`payslip-person-row`,children:[(0,f.jsx)(`div`,{className:`payslip-person-avatar`,children:`S`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:x.employee}),(0,f.jsxs)(`p`,{children:[x.employeeId,` | `,x.role]})]})]}),(0,f.jsxs)(`div`,{className:`payslip-breakdown-card`,children:[(0,f.jsxs)(`div`,{className:`payslip-breakdown-head earnings`,children:[(0,f.jsx)(`span`,{className:`section-bullet`,"aria-hidden":`true`}),(0,f.jsx)(`strong`,{children:`Earnings`})]}),(0,f.jsx)(`div`,{className:`payslip-breakdown-list`,children:x.earnings.map(e=>(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:e.label}),(0,f.jsx)(`strong`,{children:e.amount})]},e.label))}),(0,f.jsxs)(`div`,{className:`payslip-total-row earnings-total`,children:[(0,f.jsx)(`span`,{children:`Gross Earnings`}),(0,f.jsx)(`strong`,{children:x.grossSalary})]})]}),(0,f.jsxs)(`div`,{className:`payslip-breakdown-card`,children:[(0,f.jsxs)(`div`,{className:`payslip-breakdown-head deductions`,children:[(0,f.jsx)(`span`,{className:`section-bullet`,"aria-hidden":`true`}),(0,f.jsx)(`strong`,{children:`Deductions`})]}),(0,f.jsx)(`div`,{className:`payslip-breakdown-list`,children:x.deductionsList.map(e=>(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:e.label}),(0,f.jsx)(`strong`,{children:e.amount})]},e.label))}),(0,f.jsxs)(`div`,{className:`payslip-total-row deductions-total`,children:[(0,f.jsx)(`span`,{children:`Total Deductions`}),(0,f.jsx)(`strong`,{children:x.deductions})]})]}),(0,f.jsxs)(`div`,{className:`payslip-netpay-card`,children:[(0,f.jsx)(`span`,{children:`Net Pay`}),(0,f.jsx)(`strong`,{children:x.netPay}),(0,f.jsx)(`p`,{children:`Monthly take-home amount`}),(0,f.jsx)(`button`,{type:`button`,className:`payslip-netpay-icon`,"aria-label":`Salary`,children:`Rs `})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary full-width-btn payslip-primary-action`,children:`Download PDF`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn full-width-btn`,children:`View Full Payslip`})]})]})]})]})})}function Ie(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-earnings`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Payroll / Earnings & Arrears`}),(0,f.jsx)(`header`,{className:`payroll-portal-header payslip-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Earnings, Bonuses & Arrears`}),(0,f.jsx)(`p`,{children:`Special one-time payments, relocation, gratuity accrual, and salary revision history.`})]})}),(0,f.jsx)(`section`,{className:`earnings-summary-row`,children:ee.map(e=>(0,f.jsxs)(`div`,{className:`earnings-summary-card ${e.tone}`,children:[(0,f.jsxs)(`div`,{className:`earnings-summary-head`,children:[(0,f.jsx)(`span`,{className:`earnings-summary-icon`,"aria-hidden":`true`,children:e.icon}),(0,f.jsx)(`span`,{className:`earnings-summary-tag`,children:e.tag})]}),(0,f.jsx)(`strong`,{children:e.amount}),(0,f.jsx)(`span`,{children:e.title}),(0,f.jsx)(`small`,{children:e.note})]},e.title))}),(0,f.jsxs)(`section`,{className:`earnings-filter-row`,children:[(0,f.jsx)(`div`,{className:`earnings-category-tabs`,role:`tablist`,"aria-label":`Earning categories`,children:S.map((e,t)=>(0,f.jsx)(`button`,{type:`button`,className:`earnings-category-tab ${t===0?`active`:``}`,children:e},e))}),(0,f.jsxs)(`div`,{className:`earnings-filter-tools`,children:[(0,f.jsxs)(`button`,{type:`button`,className:`payslip-filter-chip`,children:[(0,f.jsx)(`span`,{className:`payslip-filter-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`rect`,{x:`3.5`,y:`4`,width:`13`,height:`12`,rx:`2.2`,stroke:`currentColor`,strokeWidth:`1.5`}),(0,f.jsx)(`path`,{d:`M6.5 2.8v2.4M13.5 2.8v2.4M3.5 8h13`,stroke:`currentColor`,strokeWidth:`1.5`,strokeLinecap:`round`})]})}),`FY 2024-25`]}),(0,f.jsxs)(`label`,{className:`payslip-search-mini earnings-search-mini`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search records...`})]})]})]}),(0,f.jsxs)(`section`,{className:`earnings-layout`,children:[(0,f.jsxs)(`div`,{className:`employee-card earnings-history-card`,children:[(0,f.jsxs)(`div`,{className:`payslip-history-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Earnings, Bonuses & Arrears History`}),(0,f.jsxs)(`p`,{children:[C.length,` records in FY 2024-25`]})]}),(0,f.jsx)(`span`,{className:`payslip-head-badge`,children:`4 Records`})]}),(0,f.jsx)(`div`,{className:`earnings-table-wrap`,children:(0,f.jsxs)(`table`,{className:`earnings-table`,children:[(0,f.jsx)(`thead`,{children:(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`th`,{children:`Description`}),(0,f.jsx)(`th`,{children:`Date`}),(0,f.jsx)(`th`,{children:`Amount`}),(0,f.jsx)(`th`,{children:`Tax Impact`}),(0,f.jsx)(`th`,{children:`Type`}),(0,f.jsx)(`th`,{children:`Action`})]})}),(0,f.jsx)(`tbody`,{children:C.map(e=>(0,f.jsxs)(`tr`,{className:e.id===te.id?`selected`:``,children:[(0,f.jsx)(`td`,{children:(0,f.jsxs)(`button`,{type:`button`,className:`earnings-record-button`,onClick:()=>s(e.id),children:[(0,f.jsxs)(`span`,{className:`earnings-record-icon ${e.typeTone}`,"aria-hidden":`true`,children:[e.type===`Bonus`?`*`:null,e.type===`Relocation`?``:null,e.type===`Arrears`?``:null,e.type===`LTA`?``:null]}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`small`,{children:e.subtitle})]})]})}),(0,f.jsx)(`td`,{children:e.date}),(0,f.jsx)(`td`,{className:`earnings-amount`,children:e.amount}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`span`,{className:`earnings-chip ${e.taxTone}`,children:e.taxImpact})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`span`,{className:`earnings-chip type ${e.typeTone}`,children:e.type})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`button`,{type:`button`,className:`earnings-action-btn`,onClick:()=>s(e.id),"aria-label":`Open ${e.title}`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`path`,{d:`M2.5 10s2.8-4.7 7.5-4.7 7.5 4.7 7.5 4.7-2.8 4.7-7.5 4.7S2.5 10 2.5 10Z`,stroke:`currentColor`,strokeWidth:`1.5`}),(0,f.jsx)(`circle`,{cx:`10`,cy:`10`,r:`2.2`,stroke:`currentColor`,strokeWidth:`1.5`})]})})})]},e.id))})]})}),(0,f.jsxs)(`div`,{className:`earnings-note-box`,children:[(0,f.jsx)(`strong`,{children:`Note:`}),` One-time payments such as bonuses, arrears, and allowances may be subject to tax deduction at source (TDS). Please review your Form 16 for exact tax treatment. Exempt allowances are subject to submission of valid proofs.`]})]}),(0,f.jsxs)(`aside`,{className:`earnings-side-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card earnings-side-card`,children:[(0,f.jsxs)(`div`,{className:`earnings-side-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Gratuity Accrued`}),(0,f.jsx)(`p`,{children:`As per Payment of Gratuity Act`})]}),(0,f.jsx)(`span`,{className:`earnings-side-tag`,children:`Auto-calculated`})]}),(0,f.jsxs)(`div`,{className:`gratuity-metrics`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Total Accrued`}),(0,f.jsx)(`strong`,{children:`Rs 2,46,154`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Eligibility`}),(0,f.jsx)(`strong`,{children:`At 5 years`})]})]}),(0,f.jsxs)(`div`,{className:`gratuity-progress-head`,children:[(0,f.jsx)(`span`,{children:`Service Progress`}),(0,f.jsx)(`strong`,{children:`73%`})]}),(0,f.jsx)(`div`,{className:`gratuity-progress-track`,children:(0,f.jsx)(`div`,{className:`gratuity-progress-fill`})}),(0,f.jsxs)(`div`,{className:`gratuity-progress-labels`,children:[(0,f.jsx)(`span`,{children:`3 yrs 8 months`}),(0,f.jsx)(`span`,{children:`5 yrs target`})]}),(0,f.jsxs)(`div`,{className:`gratuity-mini-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Joining Date`}),(0,f.jsx)(`strong`,{children:`Aug 15, 2021`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Last Basic`}),(0,f.jsx)(`strong`,{children:`Rs 56,000/mo`})]})]}),(0,f.jsxs)(`div`,{className:`gratuity-highlight-box`,children:[(0,f.jsx)(`span`,{children:`Months Completed`}),(0,f.jsx)(`strong`,{children:`44 months (as of May 2025)`})]}),(0,f.jsxs)(`div`,{className:`gratuity-formula-box`,children:[(0,f.jsx)(`span`,{children:`Formula Used`}),(0,f.jsx)(`p`,{children:`(Last Basic x 15 x Years) / 26`}),(0,f.jsx)(`strong`,{children:`(Rs 56,000 x 15 x 4.4) / 26 = Rs 2,46,154`})]})]}),(0,f.jsxs)(`div`,{className:`employee-card earnings-side-card revision-card`,children:[(0,f.jsxs)(`div`,{className:`earnings-side-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Revision History`}),(0,f.jsx)(`p`,{children:`Salary hike records`})]}),(0,f.jsx)(`span`,{className:`earnings-side-tag green`,children:`3 Revisions`})]}),(0,f.jsxs)(`div`,{className:`revision-table`,children:[(0,f.jsxs)(`div`,{className:`revision-table-head`,children:[(0,f.jsx)(`span`,{children:`Eff. Date`}),(0,f.jsx)(`span`,{children:`Old CTC`}),(0,f.jsx)(`span`,{children:`New CTC`}),(0,f.jsx)(`span`,{children:`Hike`})]}),ne.map(e=>(0,f.jsxs)(`div`,{className:`revision-table-row`,children:[(0,f.jsx)(`span`,{children:e.date}),(0,f.jsx)(`span`,{children:e.oldCtc}),(0,f.jsx)(`strong`,{children:e.newCtc}),(0,f.jsx)(`em`,{children:e.hike})]},e.date))]}),(0,f.jsxs)(`div`,{className:`revision-summary-box`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Total CTC Growth`}),(0,f.jsx)(`strong`,{children:`Rs 10.2L ' Rs 16.8L`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Since Joining`}),(0,f.jsx)(`strong`,{children:`+64.7%`})]})]})]})]})]})]})]})})}function Le(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-loans`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Payroll / Loans & Advances`}),(0,f.jsxs)(`header`,{className:`payroll-portal-header loan-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Loans & Salary Advances`}),(0,f.jsx)(`p`,{children:`Track active loans, EMI schedules, and apply for new advances.`})]}),(0,f.jsx)(`span`,{className:`loan-header-pill`,children:`Loan Active`})]}),(0,f.jsx)(`section`,{className:`loan-summary-row`,children:re.map(e=>(0,f.jsxs)(`div`,{className:`loan-summary-card ${e.tone}`,children:[(0,f.jsxs)(`div`,{className:`loan-summary-head`,children:[(0,f.jsx)(`span`,{className:`loan-summary-icon`,"aria-hidden":`true`,children:e.icon}),(0,f.jsx)(`span`,{className:`loan-summary-tag`,children:e.tag})]}),(0,f.jsx)(`strong`,{children:e.amount}),(0,f.jsx)(`span`,{children:e.title}),(0,f.jsx)(`small`,{children:e.note}),e.progress?(0,f.jsx)(`div`,{className:`loan-summary-progress`,children:(0,f.jsx)(`div`,{className:`loan-summary-progress-track`,children:(0,f.jsx)(`div`,{className:`loan-summary-progress-fill`,style:{width:`${e.progress}%`}})})}):null]},e.title))}),(0,f.jsxs)(`section`,{className:`loan-layout`,children:[(0,f.jsxs)(`div`,{className:`loan-main-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card loan-detail-card`,children:[(0,f.jsxs)(`div`,{className:`loan-detail-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Active Loan Details`}),(0,f.jsx)(`p`,{children:`Computer Purchase Loan - No-Interest`})]}),(0,f.jsx)(`span`,{className:`loan-status-pill active`,children:`Active`})]}),(0,f.jsxs)(`div`,{className:`loan-detail-grid`,children:[(0,f.jsxs)(`div`,{className:`loan-detail-tile`,children:[(0,f.jsx)(`span`,{children:`Loan Type`}),(0,f.jsx)(`strong`,{children:w.loanType})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile`,children:[(0,f.jsx)(`span`,{children:`Sanction Date`}),(0,f.jsx)(`strong`,{children:w.sanctionedDate})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile`,children:[(0,f.jsx)(`span`,{children:`Total Amount`}),(0,f.jsx)(`strong`,{children:w.totalAmount})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile highlight warm`,children:[(0,f.jsx)(`span`,{children:`Outstanding`}),(0,f.jsx)(`strong`,{children:w.outstanding})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile`,children:[(0,f.jsx)(`span`,{children:`Interest Rate`}),(0,f.jsx)(`strong`,{children:w.interestRate})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile`,children:[(0,f.jsx)(`span`,{children:`Tenure`}),(0,f.jsx)(`strong`,{children:w.tenure})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile`,children:[(0,f.jsx)(`span`,{children:`EMIs Paid`}),(0,f.jsx)(`strong`,{children:w.emisPaid})]}),(0,f.jsxs)(`div`,{className:`loan-detail-tile highlight cool`,children:[(0,f.jsx)(`span`,{children:`Next EMI`}),(0,f.jsx)(`strong`,{children:w.nextEmi}),(0,f.jsx)(`small`,{children:w.nextEmiDate})]})]}),(0,f.jsxs)(`div`,{className:`loan-progress-section`,children:[(0,f.jsxs)(`div`,{className:`loan-progress-head`,children:[(0,f.jsx)(`span`,{children:`Repayment Progress`}),(0,f.jsxs)(`strong`,{children:[w.progress,`% Completed`]})]}),(0,f.jsx)(`div`,{className:`loan-progress-track`,children:(0,f.jsx)(`div`,{className:`loan-progress-fill`,style:{width:`${w.progress}%`}})}),(0,f.jsxs)(`div`,{className:`loan-progress-meta`,children:[(0,f.jsxs)(`span`,{children:[w.totalRepaid,` repaid`]}),(0,f.jsxs)(`span`,{children:[w.remaining,` remaining`]})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card loan-schedule-card`,children:[(0,f.jsxs)(`div`,{className:`loan-schedule-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`EMI Schedule`}),(0,f.jsx)(`p`,{children:`10 installments - Nov 2024 to Aug 2025`})]}),(0,f.jsxs)(`div`,{className:`loan-schedule-legend`,children:[(0,f.jsx)(`span`,{className:`legend-item paid`,children:`Paid`}),(0,f.jsx)(`span`,{className:`legend-item upcoming`,children:`Upcoming`}),(0,f.jsx)(`span`,{className:`legend-item scheduled`,children:`Scheduled`}),(0,f.jsx)(`span`,{className:`loan-schedule-badge`,children:`10 EMIs`})]})]}),(0,f.jsx)(`div`,{className:`loan-schedule-wrap`,children:(0,f.jsxs)(`table`,{className:`loan-schedule-table`,children:[(0,f.jsx)(`thead`,{children:(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`th`,{children:`#`}),(0,f.jsx)(`th`,{children:`Month`}),(0,f.jsx)(`th`,{children:`EMI Amount`}),(0,f.jsx)(`th`,{children:`Principal`}),(0,f.jsx)(`th`,{children:`Balance`}),(0,f.jsx)(`th`,{children:`Status`}),(0,f.jsx)(`th`,{children:`Paid On`})]})}),(0,f.jsx)(`tbody`,{children:ie.map((e,t)=>(0,f.jsxs)(`tr`,{className:e.next?`next-row`:``,children:[(0,f.jsx)(`td`,{children:t+1}),(0,f.jsx)(`td`,{children:(0,f.jsxs)(`span`,{className:`loan-month-cell`,children:[(0,f.jsx)(`strong`,{children:e.month}),e.next?(0,f.jsx)(`em`,{children:`Next`}):null]})}),(0,f.jsx)(`td`,{className:`loan-emi-amount`,children:e.emiAmount}),(0,f.jsx)(`td`,{children:e.principal}),(0,f.jsx)(`td`,{className:e.balance.includes(`Closed`)?`loan-closed-balance`:``,children:e.balance}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`span`,{className:`loan-status-pill ${e.statusTone}`,children:e.status})}),(0,f.jsx)(`td`,{children:e.paidOn})]},e.month))})]})}),(0,f.jsxs)(`div`,{className:`loan-note-box`,children:[(0,f.jsx)(`strong`,{children:`Note:`}),` EMIs are auto-deducted from your monthly salary on the last working day of each month. Contact HR for pre-closure or early repayment requests.`]})]})]}),(0,f.jsxs)(`aside`,{className:`loan-side-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card loan-side-card`,children:[(0,f.jsxs)(`div`,{className:`loan-side-head`,children:[(0,f.jsx)(`strong`,{children:`Quick Actions`}),(0,f.jsx)(`p`,{children:`Loan & advance requests`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary full-width-btn loan-action-primary`,children:`Apply for New Advance`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn full-width-btn`,children:`Check Advance Eligibility`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn full-width-btn loan-muted-btn`,children:`Contact HR for Pre-closure`})]}),(0,f.jsxs)(`div`,{className:`employee-card loan-side-card`,children:[(0,f.jsxs)(`div`,{className:`loan-side-head with-status`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Loan Summary`}),(0,f.jsx)(`p`,{children:`At a glance overview`})]}),(0,f.jsx)(`span`,{className:`loan-status-pill active`,children:`Active`})]}),(0,f.jsxs)(`div`,{className:`loan-summary-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Loan Type`}),(0,f.jsx)(`strong`,{children:`Computer Purchase`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Loan ID`}),(0,f.jsx)(`strong`,{children:`#LN-2024-0042`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Sanctioned Amount`}),(0,f.jsx)(`strong`,{children:`Rs.50,000`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Total Repaid`}),(0,f.jsx)(`strong`,{className:`positive-copy`,children:`Rs.30,000`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Interest Rate`}),(0,f.jsx)(`strong`,{className:`positive-copy`,children:`0% (Nil)`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Start Date`}),(0,f.jsx)(`strong`,{children:`01 Nov 2024`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`End Date`}),(0,f.jsx)(`strong`,{children:`31 Aug 2025`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Outstanding Balance`}),(0,f.jsx)(`strong`,{className:`loan-balance-pill`,children:`Rs.20,000`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card loan-side-card`,children:[(0,f.jsxs)(`div`,{className:`loan-side-head`,children:[(0,f.jsx)(`strong`,{children:`Loan Statement`}),(0,f.jsx)(`p`,{children:`Official repayment document`})]}),(0,f.jsxs)(`div`,{className:`loan-statement-card`,children:[(0,f.jsx)(`div`,{className:`loan-statement-icon`,"aria-hidden":`true`,children:`PDF`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Loan Statement`}),(0,f.jsx)(`p`,{children:`Nov 2024 - Aug 2025`}),(0,f.jsx)(`span`,{children:`Computer Purchase Loan`})]})]}),(0,f.jsx)(`p`,{className:`loan-statement-copy`,children:`Download your complete loan statement including all EMI details, payment history, and outstanding balance for your records or tax submission.`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary full-width-btn loan-action-primary`,children:`Download Loan Statement`}),(0,f.jsx)(`small`,{className:`loan-statement-footnote`,children:`Format: PDF  |  Last updated today`})]})]})]})]})]})})}function Re(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-tax-form16`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Tax / Form 16`}),(0,f.jsx)(`header`,{className:`payroll-portal-header tax-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Tax Documents & Form 16`}),(0,f.jsx)(`p`,{children:`Download Form 16, TDS certificates, and track your tax deducted at source.`})]})}),(0,f.jsxs)(`section`,{className:`tax-ready-banner`,children:[(0,f.jsx)(`div`,{className:`tax-ready-icon`,"aria-hidden":`true`,children:`OK`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Form 16 for FY 2024-25 is ready for download.`}),(0,f.jsx)(`p`,{children:`Your Part A and Part B certificates have been generated. Download the combined PDF below.`})]}),(0,f.jsx)(`span`,{className:`tax-status-pill ready`,children:`Ready`})]}),(0,f.jsxs)(`section`,{className:`employee-card tax-docs-card`,children:[(0,f.jsxs)(`div`,{className:`tax-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Form 16 - Download`}),(0,f.jsx)(`p`,{children:`Annual TDS certificates issued by your employer`})]}),(0,f.jsx)(`span`,{className:`tax-card-tag`,children:`FY 2024-25 Active`})]}),(0,f.jsx)(`div`,{className:`tax-docs-table-wrap`,children:(0,f.jsxs)(`table`,{className:`tax-docs-table`,children:[(0,f.jsx)(`thead`,{children:(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`th`,{children:`Financial Year`}),(0,f.jsx)(`th`,{children:`Part A`}),(0,f.jsx)(`th`,{children:`Part B`}),(0,f.jsx)(`th`,{children:`Combined PDF`}),(0,f.jsx)(`th`,{children:`Status`})]})}),(0,f.jsx)(`tbody`,{children:ae.map(e=>(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`td`,{children:(0,f.jsxs)(`div`,{className:`tax-doc-year`,children:[(0,f.jsx)(`span`,{className:`tax-doc-year-icon`,"aria-hidden":`true`,children:(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M5 2.8h6.2L15 6.6v10.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Zm5.4 1.7v2.4h2.4l-2.4-2.4Z`})})}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`strong`,{children:e.label}),(0,f.jsx)(`small`,{children:e.period})]}),e.latest?(0,f.jsx)(`em`,{children:`Latest`}):null]})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`button`,{type:`button`,className:`tax-download-btn`,children:`Download Part A`})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`button`,{type:`button`,className:`tax-download-btn`,children:`Download Part B`})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`button`,{type:`button`,className:`tax-download-btn primary`,children:`Download Combined PDF`})}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`span`,{className:`tax-status-pill ready`,children:e.status})})]},e.label))})]})})]}),(0,f.jsx)(`section`,{className:`tax-overview-row`,children:oe.map(e=>(0,f.jsxs)(`div`,{className:`tax-overview-card ${e.tone}`,children:[(0,f.jsxs)(`div`,{className:`tax-overview-head`,children:[(0,f.jsx)(`span`,{className:`tax-overview-icon`,"aria-hidden":`true`,children:e.icon}),(0,f.jsx)(`span`,{className:`tax-overview-tag`,children:e.tag})]}),(0,f.jsx)(`strong`,{children:e.amount}),(0,f.jsx)(`span`,{children:e.title}),(0,f.jsx)(`small`,{children:e.note})]},e.title))}),(0,f.jsxs)(`section`,{className:`employee-card tax-tds-card`,children:[(0,f.jsxs)(`div`,{className:`tax-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Monthly TDS Deduction`}),(0,f.jsx)(`p`,{children:`Month-wise TDS deducted from salary for FY 2025-26`})]}),(0,f.jsx)(`span`,{className:`tax-card-tag`,children:`FY 2025-26`})]}),(0,f.jsx)(`div`,{className:`tax-docs-table-wrap`,children:(0,f.jsxs)(`table`,{className:`tax-docs-table tax-tds-table`,children:[(0,f.jsx)(`thead`,{children:(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`th`,{children:`Month`}),(0,f.jsx)(`th`,{children:`Gross Salary`}),(0,f.jsx)(`th`,{children:`TDS Deducted`}),(0,f.jsx)(`th`,{children:`Cumulative TDS`})]})}),(0,f.jsx)(`tbody`,{children:se.map(e=>(0,f.jsxs)(`tr`,{children:[(0,f.jsx)(`td`,{children:(0,f.jsxs)(`div`,{className:`tax-doc-year compact`,children:[(0,f.jsx)(`span`,{className:`tax-doc-year-icon blue`,"aria-hidden":`true`,children:(0,f.jsx)(`svg`,{viewBox:`0 0 20 20`,fill:`currentColor`,children:(0,f.jsx)(`path`,{d:`M5 2.8h6.2L15 6.6v10.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Zm5.4 1.7v2.4h2.4l-2.4-2.4Z`})})}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`strong`,{children:e.month}),(0,f.jsx)(`small`,{children:e.payroll})]}),e.latest?(0,f.jsx)(`em`,{children:`Latest`}):null]})}),(0,f.jsxs)(`td`,{children:[(0,f.jsx)(`strong`,{children:e.grossSalary}),(0,f.jsx)(`small`,{children:e.note})]}),(0,f.jsxs)(`td`,{className:`tax-tds-value`,children:[(0,f.jsx)(`strong`,{children:e.tdsDeducted}),(0,f.jsx)(`small`,{children:e.deductionNote})]}),(0,f.jsx)(`td`,{children:(0,f.jsx)(`span`,{className:`tax-cumulative-pill`,children:e.cumulativeTds})})]},e.month))})]})}),(0,f.jsxs)(`div`,{className:`tax-note-box`,children:[(0,f.jsx)(`strong`,{children:`Note:`}),` TDS is calculated on estimated annual income after considering your IT declarations. Monthly deduction may vary based on salary revisions or declaration changes.`]})]}),(0,f.jsxs)(`section`,{className:`employee-card tax-resource-card`,children:[(0,f.jsx)(`div`,{className:`tax-resource-icon`,"aria-hidden":`true`,children:`-`}),(0,f.jsxs)(`div`,{className:`tax-resource-copy`,children:[(0,f.jsx)(`strong`,{children:`External Resource - TRACES Portal`}),(0,f.jsx)(`p`,{children:`View Form 26AS on TRACES`}),(0,f.jsx)(`small`,{children:`Verify TDS details, tax credits, and annual consolidated tax statement on the government TRACES portal.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`tax-resource-btn`,"aria-label":`Open TRACES`,children:``})]})]})]})})}function ze(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-it-declaration`),(0,f.jsxs)(`main`,{className:`payroll-portal-main declaration-page`,children:[(0,f.jsxs)(`div`,{className:`declaration-top-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`declaration-top-tab active`,children:`Income Tax`}),(0,f.jsx)(`button`,{type:`button`,className:`declaration-top-tab`,children:`Payroll Dashboard`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Tax / IT Declaration`}),(0,f.jsx)(`header`,{className:`payroll-portal-header declaration-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Income Tax Declaration`}),(0,f.jsx)(`p`,{children:`Declare investments and submit proofs. Window open until 31 January 2026.`})]})}),(0,f.jsxs)(`section`,{className:`declaration-info-banner`,children:[(0,f.jsx)(`span`,{className:`declaration-info-icon`,"aria-hidden":`true`,children:`i`}),(0,f.jsx)(`p`,{children:`Select your tax regime first " this affects your deduction eligibility and TDS calculation.`})]}),(0,f.jsxs)(`section`,{className:`declaration-regime-section`,children:[(0,f.jsx)(`h2`,{children:`Select Tax Regime (FY 2025-26)`}),(0,f.jsx)(`div`,{className:`declaration-regime-grid`,children:ce.map(e=>(0,f.jsxs)(`button`,{type:`button`,className:`declaration-regime-card ${e.selected?`selected`:``}`,children:[(0,f.jsxs)(`div`,{className:`declaration-regime-head`,children:[(0,f.jsx)(`span`,{className:`declaration-radio ${e.selected?`selected`:``}`,"aria-hidden":`true`}),(0,f.jsx)(`strong`,{children:e.title}),e.badge?(0,f.jsx)(`span`,{className:`declaration-regime-badge`,children:e.badge}):null]}),(0,f.jsx)(`p`,{children:e.description}),(0,f.jsxs)(`div`,{className:`declaration-estimate-chip`,children:[`Est. Tax: `,e.estimatedTax]})]},e.title))})]}),(0,f.jsx)(`section`,{className:`declaration-card-grid`,children:le.map(e=>(0,f.jsxs)(`div`,{className:`employee-card declaration-section-card`,children:[(0,f.jsxs)(`div`,{className:`declaration-section-head`,children:[(0,f.jsx)(`strong`,{children:e.title}),e.tag?(0,f.jsx)(`span`,{className:`declaration-section-tag`,children:e.tag}):null]}),e.declared?(0,f.jsxs)(`div`,{className:`declaration-progress-block`,children:[(0,f.jsxs)(`div`,{className:`declaration-progress-copy`,children:[(0,f.jsx)(`span`,{children:e.declared}),(0,f.jsxs)(`strong`,{children:[e.progress,`%`]})]}),(0,f.jsx)(`div`,{className:`declaration-progress-track`,children:(0,f.jsx)(`div`,{className:`declaration-progress-fill`,style:{width:`${e.progress}%`}})})]}):null,e.hint?(0,f.jsx)(`div`,{className:`declaration-card-hint`,children:e.hint}):null,(0,f.jsx)(`div`,{className:`declaration-field-list`,children:e.fields.map(e=>(0,f.jsxs)(`label`,{className:`declaration-field`,children:[(0,f.jsx)(`span`,{children:e.label}),(0,f.jsx)(`input`,{type:`text`,value:e.value,readOnly:!0}),e.help?(0,f.jsx)(`small`,{children:e.help}):null]},e.label))})]},e.title))}),(0,f.jsxs)(`footer`,{className:`declaration-footer-bar`,children:[(0,f.jsxs)(`div`,{className:`declaration-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary declaration-save-btn`,children:`Save Declaration`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn declaration-upload-btn`,children:`Upload Investment Proofs`})]}),(0,f.jsxs)(`div`,{className:`declaration-deadline-pill`,children:[(0,f.jsx)(`span`,{children:`Proof deadline`}),(0,f.jsx)(`strong`,{children:`31 Jan 2026`})]})]})]})]})})}function Be(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-insurance`),(0,f.jsxs)(`main`,{className:`payroll-portal-main insurance-page`,children:[(0,f.jsxs)(`div`,{className:`insurance-top-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab active`,children:`Insurance & Benefits`}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab`,children:`Payroll Dashboard`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Benefits / Insurance`}),(0,f.jsx)(`header`,{className:`payroll-portal-header insurance-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`My Insurance & Benefits`}),(0,f.jsx)(`p`,{children:`View active policies, download e-cards, and upgrade your coverage.`})]})}),(0,f.jsxs)(`section`,{className:`insurance-section`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`o`}),(0,f.jsx)(`strong`,{children:`Active Policies`})]}),(0,f.jsx)(`span`,{className:`insurance-section-pill`,children:`3 Active`})]}),(0,f.jsx)(`div`,{className:`insurance-policy-grid`,children:D.map(e=>(0,f.jsxs)(`article`,{className:`insurance-policy-card`,children:[(0,f.jsxs)(`div`,{className:`insurance-policy-top`,children:[(0,f.jsxs)(`div`,{className:`insurance-policy-title`,children:[(0,f.jsx)(`span`,{className:`insurance-mini-icon ${e.accent}`,"aria-hidden":`true`,children:e.accent===`blue`?`H`:e.accent===`amber`?`P`:`L`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`p`,{children:e.provider})]})]}),(0,f.jsx)(`span`,{className:`insurance-status-chip`,children:e.status})]}),(0,f.jsxs)(`div`,{className:`insurance-policy-meta`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Policy No.`}),(0,f.jsx)(`strong`,{children:e.policyNo})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Validity`}),(0,f.jsx)(`strong`,{children:e.validity})]})]}),(0,f.jsx)(`div`,{className:`insurance-bullet-list`,children:e.bullets.map(e=>(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{className:`insurance-bullet-dot`,"aria-hidden":`true`}),(0,f.jsx)(`p`,{children:e})]},e))}),(0,f.jsxs)(`div`,{className:`insurance-policy-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn ${e.action===`E-Card`?`primary`:``}`,children:e.action}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`Policy`})]})]},e.title))})]}),(0,f.jsxs)(`section`,{className:`insurance-section insurance-topup-section`,children:[(0,f.jsx)(`div`,{className:`insurance-section-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`^`}),(0,f.jsx)(`strong`,{children:`Top-Up / Enhance GMC`})]})}),(0,f.jsx)(`p`,{className:`insurance-section-copy`,children:`Increase your medical cover at group rates - significantly cheaper than retail.`}),(0,f.jsx)(`div`,{className:`insurance-topup-grid`,children:ue.map(e=>(0,f.jsxs)(`article`,{className:`insurance-topup-card ${e.featured?`featured`:``}`,children:[(0,f.jsxs)(`div`,{className:`insurance-topup-head`,children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`span`,{className:`insurance-topup-badge`,children:e.highlight??e.badge})]}),e.featured?(0,f.jsx)(`span`,{className:`insurance-topup-popular`,children:`Most Popular`}):null,(0,f.jsxs)(`div`,{className:`insurance-topup-cover`,children:[(0,f.jsx)(`span`,{children:`Cover`}),(0,f.jsx)(`strong`,{children:e.cover})]}),(0,f.jsx)(`div`,{className:`insurance-topup-premium`,children:e.premium}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn full ${e.featured?`primary`:``}`,children:`Select`})]},`${e.title}-${e.cover}`))}),(0,f.jsx)(`div`,{className:`insurance-window-note`,children:`Enhancement window: 1-30 May 2025 annually. Enrol before the window closes to activate top-up from the next cycle.`})]}),(0,f.jsxs)(`section`,{className:`insurance-section`,children:[(0,f.jsx)(`div`,{className:`insurance-section-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon green`,"aria-hidden":`true`,children:`+`}),(0,f.jsx)(`strong`,{children:`Wellness Perks`})]})}),(0,f.jsx)(`div`,{className:`insurance-perks-grid`,children:de.map(e=>(0,f.jsxs)(`article`,{className:`insurance-perk-card`,children:[(0,f.jsx)(`div`,{className:`insurance-policy-top`,children:(0,f.jsxs)(`div`,{className:`insurance-policy-title`,children:[(0,f.jsx)(`span`,{className:`insurance-mini-icon ${e.accent}`,"aria-hidden":`true`,children:e.accent===`blue`?`G`:e.accent===`violet`?`E`:`A`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`p`,{children:e.subtitle})]})]})}),e.progress?(0,f.jsxs)(f.Fragment,{children:[(0,f.jsxs)(`div`,{className:`insurance-perk-meta`,children:[(0,f.jsx)(`span`,{children:e.metaLeft}),(0,f.jsx)(`strong`,{children:e.metaLeftValue})]}),(0,f.jsx)(`div`,{className:`insurance-progress-track`,children:(0,f.jsx)(`div`,{className:`insurance-progress-fill`,style:{width:`${e.progress}%`}})}),(0,f.jsx)(`div`,{className:`insurance-perk-footnote`,children:e.metaRight})]}):(0,f.jsxs)(f.Fragment,{children:[(0,f.jsxs)(`div`,{className:`insurance-benefit-box`,children:[(0,f.jsx)(`strong`,{children:e.benefitLabel}),(0,f.jsx)(`p`,{children:e.benefitText})]}),(0,f.jsx)(`div`,{className:`insurance-perk-footnote`,children:e.note})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn full ${e.action===`Book Now`||e.action===`Claim`?`primary`:``}`,children:e.action})]},e.title))})]})]})]})})}function Ve(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-dependents`),(0,f.jsxs)(`main`,{className:`payroll-portal-main dependents-page`,children:[(0,f.jsxs)(`div`,{className:`insurance-top-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab active`,children:`Benefits`}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab`,children:`Payroll Dashboard`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Benefits / Dependents`}),(0,f.jsxs)(`header`,{className:`payroll-portal-header dependents-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Dependents`}),(0,f.jsx)(`p`,{children:`Manage family members covered under your insurance policies.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary dependents-add-btn`,onClick:()=>u(!0),children:`+ Add Dependent`})]}),(0,f.jsx)(`section`,{className:`dependents-summary-grid`,children:fe.map(e=>(0,f.jsxs)(`article`,{className:`dependents-summary-card`,children:[(0,f.jsx)(`div`,{className:`dependents-summary-icon ${e.accent}`,"aria-hidden":`true`,children:e.accent===`blue`?`D`:e.accent===`green`?`C`:`!`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:e.label}),(0,f.jsx)(`strong`,{children:e.value}),(0,f.jsx)(`small`,{children:e.note})]})]},e.label))}),(0,f.jsxs)(`section`,{className:`dependents-layout`,children:[(0,f.jsxs)(`div`,{className:`dependents-main-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card dependents-list-card`,children:[(0,f.jsxs)(`div`,{className:`dependents-card-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`+`}),(0,f.jsx)(`strong`,{children:`Your Dependents`})]}),(0,f.jsx)(`span`,{className:`insurance-section-pill`,children:`3 Members`})]}),(0,f.jsx)(`div`,{className:`dependents-list`,children:pe.map(e=>(0,f.jsxs)(`article`,{className:`dependent-item ${e.pending?`pending`:``}`,children:[(0,f.jsxs)(`div`,{className:`dependent-item-main`,children:[(0,f.jsx)(`div`,{className:`dependent-avatar ${e.accent}`,"aria-hidden":`true`,children:e.name.charAt(0)}),(0,f.jsxs)(`div`,{className:`dependent-copy`,children:[(0,f.jsxs)(`div`,{className:`dependent-name-row`,children:[(0,f.jsx)(`strong`,{children:e.name}),(0,f.jsx)(`span`,{className:`dependent-relation-pill ${e.tagTone}`,children:e.relation})]}),(0,f.jsxs)(`p`,{children:[`DOB: `,e.dob,` / `,e.gender]}),(0,f.jsx)(`span`,{className:`dependent-coverage-pill ${e.pending?`pending`:`active`}`,children:e.coverage})]})]}),(0,f.jsxs)(`div`,{className:`dependent-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`dependent-action-btn edit`,children:`Edit`}),(0,f.jsx)(`button`,{type:`button`,className:`dependent-action-btn remove`,children:`Remove`})]})]},`${e.name}-${e.relation}`))})]}),(0,f.jsxs)(`div`,{className:`dependents-warning-bar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Important`}),(0,f.jsx)(`p`,{children:`Parents require approval as per company policy. Coverage changes will be reflected in the next payroll cycle.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`dependent-action-btn policy`,children:`View Policy`})]})]}),(0,f.jsxs)(`aside`,{className:`dependents-side-column`,children:[(0,f.jsxs)(`div`,{className:`employee-card dependents-side-card`,children:[(0,f.jsx)(`div`,{className:`dependents-side-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`o`}),(0,f.jsx)(`strong`,{children:`Insurance Coverage Summary`})]})}),(0,f.jsx)(`div`,{className:`dependents-coverage-box`,children:(0,f.jsxs)(`div`,{className:`dependents-coverage-top`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:O.policy}),(0,f.jsx)(`p`,{children:O.provider}),(0,f.jsx)(`small`,{children:O.policyNo})]}),(0,f.jsx)(`span`,{className:`insurance-section-pill`,children:O.members})]})}),(0,f.jsx)(`div`,{className:`dependents-covered-list`,children:O.covered.map(e=>(0,f.jsxs)(`div`,{className:`dependents-covered-item`,children:[(0,f.jsx)(`span`,{children:e.label}),(0,f.jsx)(`strong`,{className:`dependents-status-text ${e.tone}`,children:e.status})]},e.label))}),(0,f.jsx)(`button`,{type:`button`,className:`dependents-link-btn`,children:`View Policy Details +`})]}),(0,f.jsxs)(`div`,{className:`employee-card dependents-side-card`,children:[(0,f.jsx)(`div`,{className:`dependents-side-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`^`}),(0,f.jsx)(`strong`,{children:`Top-Up (Enhance GMC)`})]})}),(0,f.jsx)(`p`,{className:`insurance-section-copy`,children:`Increase your medical cover at group rates.`}),(0,f.jsx)(`div`,{className:`dependents-topup-list`,children:k.map(e=>(0,f.jsxs)(`div`,{className:`dependents-topup-item ${e.featured?`featured`:``}`,children:[(0,f.jsx)(`span`,{children:e.label}),(0,f.jsx)(`strong`,{children:e.price})]},e.label))}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn full`,onClick:()=>g(!0),children:`View All Top-Up Options`})]}),(0,f.jsxs)(`div`,{className:`employee-card dependents-side-card`,children:[(0,f.jsxs)(`div`,{className:`dependents-side-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`N`}),(0,f.jsx)(`strong`,{children:`Nominee Information`})]}),(0,f.jsx)(`button`,{type:`button`,className:`dependents-inline-edit`,children:`Edit`})]}),(0,f.jsxs)(`div`,{className:`dependents-nominee-card`,children:[(0,f.jsx)(`div`,{className:`dependent-avatar pink`,"aria-hidden":`true`,children:me.name.charAt(0)}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:me.name}),(0,f.jsx)(`p`,{children:me.relation})]})]}),(0,f.jsxs)(`div`,{className:`dependents-nominee-meta`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Relation`}),(0,f.jsx)(`strong`,{children:me.relation})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Linked to`}),(0,f.jsx)(`strong`,{children:me.linkedTo})]})]})]})]})]}),c?(0,f.jsx)(`div`,{className:`dependents-modal-overlay`,role:`presentation`,onClick:()=>u(!1),children:(0,f.jsxs)(`section`,{className:`dependents-modal`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`add-dependent-title`,onClick:e=>e.stopPropagation(),children:[(0,f.jsxs)(`div`,{className:`dependents-modal-head`,children:[(0,f.jsxs)(`div`,{className:`dependents-modal-title-wrap`,children:[(0,f.jsx)(`span`,{className:`dependents-modal-icon`,"aria-hidden":`true`,children:`+`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h2`,{id:`add-dependent-title`,children:`Add Dependent`}),(0,f.jsx)(`p`,{children:`Fill in the details to add a new dependent`})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`dependents-modal-close`,"aria-label":`Close add dependent dialog`,onClick:()=>u(!1),children:`-`})]}),(0,f.jsxs)(`div`,{className:`dependents-modal-section`,children:[(0,f.jsxs)(`div`,{className:`dependents-modal-section-title`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`}),(0,f.jsx)(`strong`,{children:`Personal Details`})]}),(0,f.jsxs)(`div`,{className:`dependents-modal-grid`,children:[(0,f.jsxs)(`label`,{className:`dependents-modal-field full`,children:[(0,f.jsx)(`span`,{children:`Full Name *`}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Enter full name`})]}),(0,f.jsxs)(`label`,{className:`dependents-modal-field`,children:[(0,f.jsx)(`span`,{children:`Relation *`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select relation`}),(0,f.jsx)(`option`,{children:`Spouse`}),(0,f.jsx)(`option`,{children:`Son`}),(0,f.jsx)(`option`,{children:`Daughter`}),(0,f.jsx)(`option`,{children:`Father`}),(0,f.jsx)(`option`,{children:`Mother`})]})]}),(0,f.jsxs)(`label`,{className:`dependents-modal-field`,children:[(0,f.jsx)(`span`,{children:`Date of Birth *`}),(0,f.jsxs)(`div`,{className:`dependents-modal-input with-icon`,children:[(0,f.jsx)(`input`,{type:`text`,placeholder:`DD MMM YYYY`}),(0,f.jsx)(`span`,{className:`dependents-modal-input-icon`,"aria-hidden":`true`,children:`- | `})]})]}),(0,f.jsxs)(`div`,{className:`dependents-modal-field`,children:[(0,f.jsx)(`span`,{children:`Gender *`}),(0,f.jsxs)(`div`,{className:`dependents-gender-row`,children:[(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`input`,{type:`radio`,name:`dependent-gender`,defaultChecked:!0}),` Male`]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`input`,{type:`radio`,name:`dependent-gender`}),` Female`]}),(0,f.jsxs)(`label`,{children:[(0,f.jsx)(`input`,{type:`radio`,name:`dependent-gender`}),` Other`]})]})]})]})]}),(0,f.jsxs)(`div`,{className:`dependents-modal-section`,children:[(0,f.jsxs)(`div`,{className:`dependents-modal-section-title`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`}),(0,f.jsx)(`strong`,{children:`Document Upload`})]}),(0,f.jsx)(`label`,{className:`dependents-modal-field full`,children:(0,f.jsx)(`span`,{children:`Upload ID Proof *`})}),(0,f.jsxs)(`div`,{className:`dependents-modal-upload`,children:[(0,f.jsx)(`div`,{className:`dependents-modal-upload-icon`,"aria-hidden":`true`,children:``}),(0,f.jsx)(`strong`,{children:`Click to upload or drag and drop`}),(0,f.jsx)(`small`,{children:`JPG, PNG, PDF (Max 5MB)`}),(0,f.jsx)(`button`,{type:`button`,className:`dependents-upload-btn`,children:`Choose File`})]})]}),(0,f.jsxs)(`label`,{className:`dependents-modal-check`,children:[(0,f.jsx)(`input`,{type:`checkbox`,defaultChecked:!0}),(0,f.jsx)(`span`,{children:`Include in insurance coverage`})]}),(0,f.jsxs)(`div`,{className:`dependents-modal-note`,children:[(0,f.jsx)(`div`,{children:(0,f.jsx)(`strong`,{children:`Adding a dependent may increase your total insured members.`})}),(0,f.jsxs)(`div`,{className:`dependents-modal-note-price`,children:[(0,f.jsx)(`span`,{children:`Additional premium`}),(0,f.jsx)(`strong`,{children:`Rs 4,800 / year`}),(0,f.jsx)(`small`,{children:`(est.)`})]})]}),(0,f.jsxs)(`div`,{className:`dependents-modal-foot`,children:[(0,f.jsxs)(`p`,{children:[`All fields marked `,(0,f.jsx)(`span`,{children:`*`}),` are required`]}),(0,f.jsxs)(`div`,{className:`dependents-modal-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn dependents-modal-cancel`,onClick:()=>u(!1),children:`Cancel`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary dependents-modal-submit`,children:`+ Add Dependent`})]})]})]})}):null,d?(0,f.jsx)(`div`,{className:`dependents-modal-overlay`,role:`presentation`,onClick:()=>g(!1),children:(0,f.jsxs)(`section`,{className:`topup-modal`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`topup-options-title`,onClick:e=>e.stopPropagation(),children:[(0,f.jsxs)(`div`,{className:`topup-modal-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h2`,{id:`topup-options-title`,children:`All Top-Up Options`}),(0,f.jsx)(`p`,{children:`Enhance your medical coverage with our top-up plans at exclusive group rates.`})]}),(0,f.jsxs)(`div`,{className:`topup-modal-head-actions`,children:[(0,f.jsxs)(`div`,{className:`topup-provider-card`,children:[(0,f.jsx)(`strong`,{children:`Want to know more about these plans?`}),(0,f.jsx)(`button`,{type:`button`,className:`topup-provider-link`,children:`Visit Insurance Provider Website`})]}),(0,f.jsx)(`button`,{type:`button`,className:`dependents-modal-close`,"aria-label":`Close top-up options dialog`,onClick:()=>g(!1),children:`x`})]})]}),(0,f.jsxs)(`div`,{className:`topup-comparison-table`,children:[(0,f.jsxs)(`div`,{className:`topup-comparison-grid topup-comparison-head`,children:[(0,f.jsx)(`div`,{className:`topup-comparison-label`,children:`Plan Details`}),xe.map(e=>(0,f.jsxs)(`div`,{className:`topup-plan-card ${e.featured?`featured`:``}`,children:[(0,f.jsx)(`span`,{className:`topup-plan-tag`,children:e.name}),(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`small`,{children:e.subtitle})]},e.title))]}),[[`Additional Coverage`,`coverage`],[`Total Coverage (With GMC)`,`totalCoverage`],[`Annual Premium`,`annualPremium`],[`Payroll Deduction`,`payrollDeduction`],[`Coverage for`,`coverageFor`],[`Policy Type`,`policyType`],[`Network Hospitals`,`hospitals`]].map(([e,t])=>(0,f.jsxs)(`div`,{className:`topup-comparison-grid topup-comparison-row`,children:[(0,f.jsx)(`div`,{className:`topup-comparison-label`,children:e}),xe.map(n=>(0,f.jsx)(`div`,{className:`topup-comparison-value ${n.featured?`featured`:``}`,children:n[t]},`${n.title}-${e}`))]},e)),[`Pre-existing Diseases`,`Maternity Benefits`,`AYUSH Treatment`,`Domiciliary Hospitalization`].map(e=>(0,f.jsxs)(`div`,{className:`topup-comparison-grid topup-comparison-row`,children:[(0,f.jsx)(`div`,{className:`topup-comparison-label`,children:e}),xe.map(t=>(0,f.jsx)(`div`,{className:`topup-comparison-value tick ${t.featured?`featured`:``}`,children:`OK`},`${t.title}-${e}`))]},e)),(0,f.jsxs)(`div`,{className:`topup-comparison-grid topup-comparison-row topup-comparison-actions`,children:[(0,f.jsx)(`div`,{className:`topup-comparison-label`}),xe.map(e=>(0,f.jsx)(`div`,{className:`topup-comparison-value ${e.featured?`featured`:``}`,children:(0,f.jsx)(`button`,{type:`button`,className:`topup-select-btn ${e.featured?`primary`:``}`,children:e.featured?`OK Select Plan`:`Select Plan`})},`${e.title}-action`))]})]}),(0,f.jsxs)(`div`,{className:`topup-modal-note`,children:[(0,f.jsx)(`strong`,{children:`Important Note`}),(0,f.jsx)(`p`,{children:`Top-up premium is applicable on a yearly basis and will be deducted via payroll. Coverage will be effective from the next policy renewal date.`})]})]})}):null]})]})})}function He(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-statutory`),(0,f.jsxs)(`main`,{className:`payroll-portal-main statutory-page`,children:[(0,f.jsxs)(`div`,{className:`insurance-top-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab active`,children:`Benefits`}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab`,children:`Payroll Dashboard`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Statutory / PF & Statutory Benefits`}),(0,f.jsxs)(`header`,{className:`payroll-portal-header statutory-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`PF, ESI & Statutory Benefits`}),(0,f.jsx)(`p`,{children:`Provident Fund, gratuity, and ESI details maintained as per Indian labour law.`})]}),(0,f.jsxs)(`div`,{className:`statutory-header-pills`,children:[(0,f.jsx)(`span`,{className:`statutory-head-pill green`,children:`PF Active`}),(0,f.jsx)(`span`,{className:`statutory-head-pill`,children:`FY 2024-25`})]})]}),(0,f.jsxs)(`section`,{className:`statutory-uan-card`,children:[(0,f.jsxs)(`div`,{className:`statutory-uan-main`,children:[(0,f.jsx)(`span`,{className:`statutory-uan-icon`,"aria-hidden":`true`,children:`U`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Universal Account Number (UAN)`}),(0,f.jsx)(`strong`,{children:`1009 8765 4321`}),(0,f.jsx)(`small`,{children:`EPFO Member ID: MBN/BAN/000417`})]})]}),(0,f.jsxs)(`div`,{className:`statutory-uan-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`EPFO Portal`}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`PF Passbook`})]})]}),(0,f.jsxs)(`section`,{className:`statutory-layout`,children:[(0,f.jsxs)(`div`,{className:`statutory-main-column`,children:[(0,f.jsxs)(`section`,{className:`employee-card statutory-table-card`,children:[(0,f.jsxs)(`div`,{className:`statutory-card-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`^`}),(0,f.jsx)(`strong`,{children:`PF Contributions (Monthly)`})]}),(0,f.jsx)(`span`,{className:`insurance-section-pill`,children:`FY 2024-25`})]}),(0,f.jsxs)(`div`,{className:`statutory-contribution-table`,children:[(0,f.jsxs)(`div`,{className:`statutory-table-head`,children:[(0,f.jsx)(`span`,{children:`Component`}),(0,f.jsx)(`span`,{children:`Monthly`}),(0,f.jsx)(`span`,{children:`Annual`})]}),he.map(e=>(0,f.jsxs)(`div`,{className:`statutory-table-row`,children:[(0,f.jsxs)(`div`,{className:`statutory-component-cell`,children:[(0,f.jsx)(`span`,{className:`statutory-mini-icon ${e.accent}`,"aria-hidden":`true`,children:e.accent===`blue`?`E`:e.accent===`green`?`R`:`P`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`small`,{children:e.note})]})]}),(0,f.jsx)(`strong`,{children:e.monthly}),(0,f.jsx)(`strong`,{children:e.annual})]},e.title)),(0,f.jsxs)(`div`,{className:`statutory-table-total`,children:[(0,f.jsx)(`span`,{children:`Total PF (Employee + ER)`}),(0,f.jsx)(`strong`,{children:`Rs 10,400`}),(0,f.jsx)(`strong`,{children:`Rs 1,24,800`})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card statutory-nomination-card`,children:[(0,f.jsxs)(`div`,{className:`statutory-card-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`N`}),(0,f.jsx)(`strong`,{children:`PF Nomination - Form 2`})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`Update Nomination`})]}),(0,f.jsxs)(`div`,{className:`statutory-nomination-grid`,children:[(0,f.jsxs)(`div`,{className:`statutory-nomination-box nominee`,children:[(0,f.jsx)(`span`,{children:`Nominee Name`}),(0,f.jsxs)(`div`,{className:`statutory-nominee-person`,children:[(0,f.jsx)(`span`,{className:`dependent-avatar pink`,"aria-hidden":`true`,children:`P`}),(0,f.jsx)(`strong`,{children:`Priya Anand`})]})]}),(0,f.jsxs)(`div`,{className:`statutory-nomination-box`,children:[(0,f.jsx)(`span`,{children:`Relationship`}),(0,f.jsx)(`strong`,{children:(0,f.jsx)(`span`,{className:`dependent-relation-pill violet`,children:`Spouse`})})]}),(0,f.jsxs)(`div`,{className:`statutory-nomination-box`,children:[(0,f.jsx)(`span`,{children:`Nominee DOB`}),(0,f.jsx)(`strong`,{children:`18 June 1995`})]}),(0,f.jsxs)(`div`,{className:`statutory-nomination-box`,children:[(0,f.jsx)(`span`,{children:`Share %`}),(0,f.jsx)(`strong`,{children:`100%`}),(0,f.jsx)(`div`,{className:`insurance-progress-track`,children:(0,f.jsx)(`div`,{className:`insurance-progress-fill`,style:{width:`100%`}})})]})]})]})]}),(0,f.jsxs)(`aside`,{className:`statutory-side-column`,children:[(0,f.jsxs)(`section`,{className:`employee-card statutory-side-card`,children:[(0,f.jsxs)(`div`,{className:`statutory-side-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`G`}),(0,f.jsx)(`strong`,{children:`Gratuity Accrued`})]}),(0,f.jsx)(`span`,{className:`insurance-section-pill`,children:`Accruing`})]}),(0,f.jsxs)(`div`,{className:`statutory-gratuity-box`,children:[(0,f.jsx)(`span`,{children:`Accrued Amount`}),(0,f.jsx)(`strong`,{children:`Rs 2,46,154`}),(0,f.jsx)(`small`,{children:`3 yrs 8 months of service`})]}),(0,f.jsxs)(`div`,{className:`statutory-progress-copy`,children:[(0,f.jsx)(`span`,{children:`Progress to 5-year eligibility`}),(0,f.jsx)(`strong`,{children:`73%`})]}),(0,f.jsx)(`div`,{className:`insurance-progress-track`,children:(0,f.jsx)(`div`,{className:`insurance-progress-fill`,style:{width:`73%`}})}),(0,f.jsx)(`p`,{className:`statutory-side-note`,children:`Full eligibility unlocks at 5 years of service`})]}),(0,f.jsxs)(`section`,{className:`employee-card statutory-side-card`,children:[(0,f.jsx)(`div`,{className:`statutory-side-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`E`}),(0,f.jsx)(`strong`,{children:`ESI Status`})]})}),(0,f.jsxs)(`div`,{className:`statutory-esi-row`,children:[(0,f.jsx)(`span`,{children:`Employee State Insurance`}),(0,f.jsx)(`strong`,{className:`statutory-esi-pill`,children:`Not Applicable`})]}),(0,f.jsxs)(`div`,{className:`statutory-esi-alert`,children:[(0,f.jsx)(`strong`,{children:`Why ESI doesn't apply?`}),(0,f.jsx)(`p`,{children:`ESI applies only if gross salary is Rs 21,000/month. Your salary exceeds this threshold.`})]}),(0,f.jsxs)(`div`,{className:`statutory-esi-metrics`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`ESI Wage Ceiling`}),(0,f.jsx)(`strong`,{children:`Rs 21,000 / month`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Your Gross Salary`}),(0,f.jsx)(`strong`,{className:`danger`,children:`Exceeds Limit`})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card statutory-side-card`,children:[(0,f.jsx)(`div`,{className:`statutory-side-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`Q`}),(0,f.jsx)(`strong`,{children:`Quick Links`})]})}),(0,f.jsx)(`div`,{className:`statutory-links-list`,children:ge.map(e=>(0,f.jsxs)(`button`,{type:`button`,className:`statutory-link-item`,children:[(0,f.jsx)(`span`,{children:e}),(0,f.jsx)(`strong`,{children:`-`})]},e))})]})]})]}),(0,f.jsxs)(`footer`,{className:`statutory-note-bar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Note`}),(0,f.jsx)(`p`,{children:`PF contributions and gratuity are calculated as per the applicable Indian labour laws and company policy. For any discrepancies, please contact HR or refer to the respective statutory portals.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`Contact HR`})]})]})]})})}function Ue(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-exit-ff`),(0,f.jsxs)(`main`,{className:`payroll-portal-main exit-page`,children:[(0,f.jsxs)(`div`,{className:`insurance-top-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab active`,children:`Exit & F&F`}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab`,children:`Payroll Dashboard`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Other / Exit & Full & Final Settlement`}),(0,f.jsxs)(`header`,{className:`payroll-portal-header exit-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Exit & Full & Final Settlement`}),(0,f.jsx)(`p`,{children:`Manage your exit process - notice period, settlement status, and final documents.`})]}),(0,f.jsxs)(`div`,{className:`statutory-header-pills`,children:[(0,f.jsx)(`span`,{className:`statutory-head-pill amber`,children:`Not Initiated`}),(0,f.jsx)(`span`,{className:`statutory-head-pill`,children:`FY 2024-25`})]})]}),(0,f.jsxs)(`section`,{className:`exit-banner`,children:[(0,f.jsxs)(`div`,{className:`exit-banner-copy`,children:[(0,f.jsx)(`span`,{className:`exit-banner-icon`,"aria-hidden":`true`,children:`i`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`No Active Resignation on Record`}),(0,f.jsx)(`p`,{children:`This section will activate upon resignation initiation. Please contact HR to begin the exit process.`})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`Contact HR`})]}),(0,f.jsxs)(`section`,{className:`employee-card exit-settlement-card`,children:[(0,f.jsxs)(`div`,{className:`statutory-card-head`,children:[(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:``}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Settlement Tracker`}),(0,f.jsx)(`p`,{className:`insurance-section-copy`,children:`Breakdown of all components in your full & final settlement`})]})]}),(0,f.jsx)(`span`,{className:`exit-status-pill hold`,children:`On Hold`})]}),(0,f.jsxs)(`div`,{className:`exit-table`,children:[(0,f.jsxs)(`div`,{className:`exit-table-head`,children:[(0,f.jsx)(`span`,{children:`Component`}),(0,f.jsx)(`span`,{children:`Amount`}),(0,f.jsx)(`span`,{children:`Status`})]}),_e.map(e=>(0,f.jsxs)(`div`,{className:`exit-table-row`,children:[(0,f.jsxs)(`div`,{className:`exit-component-cell`,children:[(0,f.jsx)(`span`,{className:`exit-mini-icon ${e.accent}`,"aria-hidden":`true`,children:e.accent===`green`?`N`:e.accent===`amber`?`L`:e.accent===`blue`?`G`:`'`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`small`,{children:e.note})]})]}),(0,f.jsx)(`strong`,{className:e.negative?`negative`:``,children:e.amount}),(0,f.jsx)(`span`,{className:`exit-status-pill ${e.tone}`,children:e.status})]},e.title)),(0,f.jsxs)(`div`,{className:`exit-table-total`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Net F&F Amount`}),(0,f.jsx)(`small`,{children:`Total after deductions`})]}),(0,f.jsx)(`strong`,{children:`Rs 2,48,487`}),(0,f.jsx)(`span`,{className:`exit-status-pill hold`,children:`On Hold`})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card exit-documents-card`,children:[(0,f.jsx)(`div`,{className:`statutory-card-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`D`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Final Documents`}),(0,f.jsx)(`p`,{className:`insurance-section-copy`,children:`Documents will be available once your exit process is completed.`})]})]})}),(0,f.jsx)(`div`,{className:`exit-documents-grid`,children:ve.map(e=>(0,f.jsxs)(`article`,{className:`exit-document-tile`,children:[(0,f.jsx)(`span`,{className:`exit-document-icon ${e.accent}`,"aria-hidden":`true`,children:e.accent===`blue`?`E`:e.accent===`green`?`R`:`F`}),(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`p`,{children:e.note}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn full`,children:`Download`})]},e.title))}),(0,f.jsx)(`div`,{className:`exit-warning-strip`,children:`Documents will be enabled after settlement completion. Please ensure all clearances are obtained from the respective departments.`})]}),(0,f.jsxs)(`footer`,{className:`statutory-note-bar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Important Note`}),(0,f.jsx)(`p`,{children:`The full & final settlement amount is calculated as per company policy and applicable Indian labour laws. All pending dues, recoveries, and statutory payouts will be settled within 45 days of the last working date. For queries, contact your HR Business Partner.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`Contact HR`})]})]})]})})}function We(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-settings-help`),(0,f.jsxs)(`main`,{className:`payroll-portal-main settings-page`,children:[(0,f.jsxs)(`div`,{className:`insurance-top-tabs`,children:[(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab active`,children:`Settings & Help`}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-top-tab`,children:`Payroll Dashboard`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Other / Settings & Help`}),(0,f.jsxs)(`header`,{className:`payroll-portal-header settings-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Settings & Help`}),(0,f.jsx)(`p`,{children:`Manage your preferences, security settings, and get support for payroll services.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn primary`,children:`Save Preferences`})]}),(0,f.jsxs)(`section`,{className:`settings-summary-row`,children:[(0,f.jsxs)(`div`,{className:`settings-mini-card`,children:[(0,f.jsx)(`span`,{className:`settings-mini-icon blue`,"aria-hidden":`true`,children:`N`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Notifications Active`}),(0,f.jsx)(`p`,{children:`3 channels enabled`})]})]}),(0,f.jsxs)(`div`,{className:`settings-mini-card`,children:[(0,f.jsx)(`span`,{className:`settings-mini-icon green`,"aria-hidden":`true`,children:`S`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`2FA Enabled`}),(0,f.jsx)(`p`,{children:`Security is up to date`})]})]}),(0,f.jsxs)(`div`,{className:`settings-mini-card`,children:[(0,f.jsx)(`span`,{className:`settings-mini-icon amber`,"aria-hidden":`true`,children:`?`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Need Help?`}),(0,f.jsx)(`p`,{children:`Average response time: 4 hrs`})]})]})]}),(0,f.jsxs)(`section`,{className:`settings-layout`,children:[(0,f.jsx)(`div`,{className:`settings-main-column`,children:ye.map(e=>(0,f.jsxs)(`section`,{className:`employee-card settings-card`,children:[(0,f.jsx)(`div`,{className:`statutory-card-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:` | `}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`p`,{className:`insurance-section-copy`,children:e.description})]})]})}),(0,f.jsx)(`div`,{className:`settings-item-list`,children:e.items.map(e=>(0,f.jsxs)(`label`,{className:`settings-toggle-row`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e}),(0,f.jsx)(`p`,{children:`Enabled for your employee profile`})]}),(0,f.jsx)(`span`,{className:`settings-toggle on`,"aria-hidden":`true`,children:(0,f.jsx)(`span`,{})})]},e))}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:e.action})]},e.title))}),(0,f.jsxs)(`aside`,{className:`settings-side-column`,children:[(0,f.jsxs)(`section`,{className:`employee-card settings-side-card`,children:[(0,f.jsx)(`div`,{className:`statutory-side-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`A`}),(0,f.jsx)(`strong`,{children:`Account Preferences`})]})}),(0,f.jsxs)(`div`,{className:`settings-form-grid`,children:[(0,f.jsxs)(`label`,{className:`settings-field`,children:[(0,f.jsx)(`span`,{children:`Language`}),(0,f.jsxs)(`select`,{defaultValue:`English`,children:[(0,f.jsx)(`option`,{children:`English`}),(0,f.jsx)(`option`,{children:`Hindi`})]})]}),(0,f.jsxs)(`label`,{className:`settings-field`,children:[(0,f.jsx)(`span`,{children:`Timezone`}),(0,f.jsxs)(`select`,{defaultValue:`IST`,children:[(0,f.jsx)(`option`,{children:`IST`}),(0,f.jsx)(`option`,{children:`UTC`})]})]}),(0,f.jsxs)(`label`,{className:`settings-field full`,children:[(0,f.jsx)(`span`,{children:`Default Support Channel`}),(0,f.jsxs)(`select`,{defaultValue:`Email`,children:[(0,f.jsx)(`option`,{children:`Email`}),(0,f.jsx)(`option`,{children:`Phone`}),(0,f.jsx)(`option`,{children:`Ticket Portal`})]})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card settings-side-card`,children:[(0,f.jsx)(`div`,{className:`statutory-side-head`,children:(0,f.jsxs)(`div`,{className:`insurance-section-title`,children:[(0,f.jsx)(`span`,{className:`insurance-section-icon blue`,"aria-hidden":`true`,children:`H`}),(0,f.jsx)(`strong`,{children:`Help & Support`})]})}),(0,f.jsx)(`div`,{className:`settings-support-list`,children:be.map(e=>(0,f.jsxs)(`article`,{className:`settings-support-item`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.title}),(0,f.jsx)(`p`,{children:e.description})]}),(0,f.jsx)(`button`,{type:`button`,className:`settings-support-btn ${e.accent}`,children:e.action})]},e.title))})]})]})]}),(0,f.jsxs)(`footer`,{className:`statutory-note-bar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Support Note`}),(0,f.jsx)(`p`,{children:`For payroll-critical issues, support requests are prioritized during business hours. Preference changes are applied immediately to your employee portal profile.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`insurance-action-btn`,children:`Contact Support`})]})]})]})})}function Ge(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-reimbursements`),(0,f.jsxs)(`main`,{className:`payroll-portal-main claims-page claims-page-revamp`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{className:`payslip-inline-icon`,"aria-hidden":`true`,children:(0,f.jsxs)(`svg`,{viewBox:`0 0 20 20`,fill:`none`,children:[(0,f.jsx)(`circle`,{cx:`9`,cy:`9`,r:`5.5`,stroke:`currentColor`,strokeWidth:`1.8`}),(0,f.jsx)(`path`,{d:`m13.2 13.2 3.3 3.3`,stroke:`currentColor`,strokeWidth:`1.8`,strokeLinecap:`round`})]})}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsx)(`div`,{className:`payslip-breadcrumb`,children:`Claims / Reimbursements & Claims`}),(0,f.jsx)(`header`,{className:`payroll-portal-header claims-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Reimbursements & Claims`}),(0,f.jsx)(`p`,{children:`Submit expense claims, track status, and download settlement acknowledgements.`})]})}),(0,f.jsxs)(`section`,{className:`claims-layout claims-layout-revamp`,children:[(0,f.jsxs)(`div`,{className:`employee-card claim-form-card claim-form-card-revamp`,children:[(0,f.jsx)(`div`,{className:`claims-card-head claims-card-head-form`,children:(0,f.jsxs)(`div`,{className:`claims-title-group`,children:[(0,f.jsx)(`span`,{className:`claims-card-icon soft-blue`,"aria-hidden":`true`,children:`+`}),(0,f.jsx)(`strong`,{children:`Raise New Claim`})]})}),(0,f.jsxs)(`div`,{className:`claims-form-grid`,children:[(0,f.jsxs)(`label`,{className:`claims-field`,children:[(0,f.jsx)(`span`,{children:`Claim Type`}),(0,f.jsx)(`div`,{className:`claims-input-shell select-shell`,children:(0,f.jsxs)(`select`,{defaultValue:`Travel`,children:[(0,f.jsx)(`option`,{children:`Travel`}),(0,f.jsx)(`option`,{children:`Internet`}),(0,f.jsx)(`option`,{children:`Food`})]})})]}),(0,f.jsxs)(`label`,{className:`claims-field`,children:[(0,f.jsx)(`span`,{children:`Bill Date`}),(0,f.jsxs)(`div`,{className:`claims-input-shell with-icon`,children:[(0,f.jsx)(`input`,{type:`text`,placeholder:`mm/dd/yyyy`}),(0,f.jsx)(`span`,{className:`claims-input-icon`,"aria-hidden":`true`,children:`- | `})]})]}),(0,f.jsxs)(`label`,{className:`claims-field`,children:[(0,f.jsx)(`span`,{children:`Amount`}),(0,f.jsxs)(`div`,{className:`claims-input-shell with-prefix`,children:[(0,f.jsx)(`span`,{className:`claims-input-prefix`,"aria-hidden":`true`,children:`Rs `}),(0,f.jsx)(`input`,{type:`text`,placeholder:`0.00`})]})]}),(0,f.jsxs)(`label`,{className:`claims-field`,children:[(0,f.jsxs)(`span`,{children:[`Project / Cost Centre `,(0,f.jsx)(`small`,{children:`(Optional)`})]}),(0,f.jsx)(`div`,{className:`claims-input-shell`,children:(0,f.jsx)(`input`,{type:`text`,placeholder:`e.g. Project Alpha`})})]}),(0,f.jsxs)(`label`,{className:`claims-field full`,children:[(0,f.jsx)(`span`,{children:`Description`}),(0,f.jsx)(`div`,{className:`claims-input-shell textarea-shell`,children:(0,f.jsx)(`textarea`,{rows:`4`,placeholder:`Briefly describe the expense...`})})]}),(0,f.jsxs)(`div`,{className:`claims-upload-box full`,children:[(0,f.jsx)(`span`,{children:`Upload Receipt`}),(0,f.jsxs)(`div`,{className:`claims-upload-drop`,children:[(0,f.jsx)(`div`,{className:`claims-upload-icon`,"aria-hidden":`true`,children:`^`}),(0,f.jsxs)(`strong`,{children:[`Drag & drop or `,(0,f.jsx)(`button`,{type:`button`,className:`claims-browse-link`,children:`browse`})]}),(0,f.jsx)(`small`,{children:`PDF, JPG, PNG - Max 5MB`})]})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary full-width-btn claims-submit-btn`,children:`Submit Claim ->`})]}),(0,f.jsx)(`div`,{className:`claims-history-column`,children:(0,f.jsxs)(`div`,{className:`employee-card claims-history-card claims-history-card-revamp`,children:[(0,f.jsxs)(`div`,{className:`claims-card-head with-meta`,children:[(0,f.jsxs)(`div`,{className:`claims-title-group`,children:[(0,f.jsx)(`span`,{className:`claims-head-swirl`,"aria-hidden":`true`,children:`-`}),(0,f.jsx)(`strong`,{children:`Claim History`})]}),(0,f.jsx)(`span`,{children:`3 Claims`})]}),(0,f.jsxs)(`div`,{className:`claim-history-stack`,children:[(0,f.jsxs)(`div`,{className:`claim-history-item featured`,children:[(0,f.jsxs)(`div`,{className:`claim-history-topline`,children:[(0,f.jsxs)(`div`,{className:`claim-history-title-wrap`,children:[(0,f.jsx)(`span`,{className:`claim-history-icon travel`,"aria-hidden":`true`,children:`T`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:T[0].title}),(0,f.jsxs)(`p`,{children:[T[0].id,` - 28 Apr 2025`]})]})]}),(0,f.jsx)(`span`,{className:`claims-status-chip review`,children:T[0].status})]}),(0,f.jsx)(`div`,{className:`claim-progress-row claim-progress-row-timeline`,children:T[0].progress.map(e=>(0,f.jsxs)(`div`,{className:`claim-progress-step`,children:[(0,f.jsx)(`span`,{className:`claim-progress-dot ${e.done?`done`:``}`}),(0,f.jsx)(`small`,{children:e.label})]},e.label))}),(0,f.jsxs)(`div`,{className:`claim-history-foot`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Claimed`}),(0,f.jsx)(`strong`,{children:T[0].amount})]}),(0,f.jsx)(`button`,{type:`button`,className:`claims-inline-btn`,children:`View`})]})]}),(0,f.jsxs)(`div`,{className:`claim-history-item success`,children:[(0,f.jsxs)(`div`,{className:`claim-history-topline`,children:[(0,f.jsxs)(`div`,{className:`claim-history-title-wrap`,children:[(0,f.jsx)(`span`,{className:`claim-history-icon internet`,"aria-hidden":`true`,children:`I`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:T[1].title}),(0,f.jsxs)(`p`,{children:[T[1].id,` - 10 Apr 2025`]})]})]}),(0,f.jsx)(`span`,{className:`claims-status-chip paid`,children:T[1].status})]}),(0,f.jsxs)(`div`,{className:`claim-metric-row`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Claimed`}),(0,f.jsx)(`strong`,{children:T[1].claimed})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Approved`}),(0,f.jsx)(`strong`,{children:T[1].approved})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Paid On`}),(0,f.jsx)(`strong`,{children:T[1].paidOn})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`claims-action-chip success-action`,children:T[1].action})]}),(0,f.jsxs)(`div`,{className:`claim-history-item danger`,children:[(0,f.jsxs)(`div`,{className:`claim-history-topline`,children:[(0,f.jsxs)(`div`,{className:`claim-history-title-wrap`,children:[(0,f.jsx)(`span`,{className:`claim-history-icon meal`,"aria-hidden":`true`,children:`F`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:T[2].title}),(0,f.jsxs)(`p`,{children:[T[2].id,` - 01 Mar 2025`]})]})]}),(0,f.jsx)(`span`,{className:`claims-status-chip rejected`,children:T[2].status})]}),(0,f.jsxs)(`div`,{className:`claims-reason-box`,children:[(0,f.jsx)(`span`,{className:`claims-reason-icon`,"aria-hidden":`true`,children:`!`}),(0,f.jsxs)(`span`,{children:[`Reason: `,T[2].reason]})]}),(0,f.jsxs)(`div`,{className:`claim-metric-row single danger-foot`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Claimed`}),(0,f.jsx)(`strong`,{children:T[2].claimed})]}),(0,f.jsx)(`button`,{type:`button`,className:`claims-action-chip danger-action`,children:T[2].action})]})]})]})]})}),(0,f.jsx)(`aside`,{className:`claims-activity-column claims-activity-column-revamp`,children:(0,f.jsxs)(`div`,{className:`employee-card claims-activity-card claims-activity-card-revamp`,children:[(0,f.jsx)(`div`,{className:`claims-card-head`,children:(0,f.jsxs)(`div`,{className:`claims-title-group`,children:[(0,f.jsx)(`span`,{className:`claims-card-icon soft-violet`,"aria-hidden":`true`,children:`*`}),(0,f.jsx)(`strong`,{children:`Activity`})]})}),(0,f.jsx)(`div`,{className:`claims-activity-list`,children:E.map((e,t)=>(0,f.jsxs)(`div`,{className:`claims-activity-item`,children:[(0,f.jsxs)(`div`,{className:`claims-activity-rail`,children:[(0,f.jsx)(`span`,{className:`claims-activity-dot ${e.tone}`}),t<E.length-1?(0,f.jsx)(`span`,{className:`claims-activity-line`}):null]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:e.text}),(0,f.jsx)(`p`,{children:e.subtext}),e.time?(0,f.jsx)(`small`,{children:e.time}):null]})]},`${e.text}-${e.subtext}`))}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn full-width-btn claims-view-all-btn`,children:`View All Activity`})]})})]}),(0,f.jsx)(`div`,{className:`claims-footnote`,children:`Your data is secure and will only be used for reimbursement processing and compliance.`})]})]})})}function Ke(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-personal-info`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`,children:`S`}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsxs)(`div`,{className:`payroll-breadcrumbs`,children:[(0,f.jsx)(`span`,{children:`Profile`}),(0,f.jsx)(`span`,{children:`/`}),(0,f.jsx)(`strong`,{children:`Personal Info`})]}),(0,f.jsxs)(`header`,{className:`payroll-portal-header personal-info-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Personal Information`}),(0,f.jsx)(`p`,{children:`View and manage your personal details.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,children:`Edit Information`})]}),(0,f.jsxs)(`section`,{className:`employee-card personal-profile-card`,children:[(0,f.jsxs)(`div`,{className:`personal-profile-main`,children:[(0,f.jsx)(`div`,{className:`personal-profile-avatar`,children:`SJ`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`span`,{children:`sanjana@company.com  |  EMP12345`})]})]}),(0,f.jsxs)(`div`,{className:`personal-profile-meta-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Product Design`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Location`}),(0,f.jsx)(`strong`,{children:`Bangalore, India`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Date of Joining`}),(0,f.jsx)(`strong`,{children:`15 Jan 2022`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Manager`}),(0,f.jsx)(`strong`,{children:`David Wilson`})]})]})]}),(0,f.jsxs)(`section`,{className:`personal-info-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Basic Details`})}),(0,f.jsxs)(`div`,{className:`personal-detail-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Full Name`}),(0,f.jsx)(`strong`,{children:`Sanjana`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Date of Birth`}),(0,f.jsx)(`strong`,{children:`12 Mar 1994`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Gender`}),(0,f.jsx)(`strong`,{children:`Female`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Blood Group`}),(0,f.jsx)(`strong`,{children:`B+`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Marital Status`}),(0,f.jsx)(`strong`,{children:`Unmarried`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Nationality`}),(0,f.jsx)(`strong`,{children:`Indian`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Family Details`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`4 Members`})]}),(0,f.jsxs)(`div`,{className:`family-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sarah Carter`}),(0,f.jsx)(`span`,{children:`Spouse`}),(0,f.jsx)(`em`,{children:`Active`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Emma Carter`}),(0,f.jsx)(`span`,{children:`Child`}),(0,f.jsx)(`em`,{children:`Minor`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Robert Carter`}),(0,f.jsx)(`span`,{children:`Father`}),(0,f.jsx)(`em`,{children:`Active`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Linda Carter`}),(0,f.jsx)(`span`,{children:`Mother`}),(0,f.jsx)(`em`,{children:`Active`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Contact Details`})}),(0,f.jsxs)(`div`,{className:`contact-detail-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Work Email`}),(0,f.jsx)(`strong`,{children:`sanjana@company.com`}),(0,f.jsx)(`em`,{children:`Work`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Personal Email`}),(0,f.jsx)(`strong`,{children:`sanjana04@gmail.com`}),(0,f.jsx)(`em`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Phone Number`}),(0,f.jsx)(`strong`,{children:`+91 97654 32109`}),(0,f.jsx)(`em`,{children:`Primary`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Alternate Phone`}),(0,f.jsx)(`strong`,{children:`+91 91234 56789`}),(0,f.jsx)(`em`,{children:`Alt`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel emergency-panel`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Emergency Contact`}),(0,f.jsx)(`span`,{className:`mini-pill warning-pill`,children:`Primary`})]}),(0,f.jsxs)(`div`,{className:`emergency-contact-card`,children:[(0,f.jsx)(`strong`,{children:`Sarah Carter`}),(0,f.jsx)(`span`,{children:`Relationship: Spouse`})]}),(0,f.jsxs)(`div`,{className:`contact-detail-list compact-contact-list`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Phone Number`}),(0,f.jsx)(`strong`,{children:`+91 97654 32109`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Address`}),(0,f.jsx)(`strong`,{children:`123, Green Park Layout, Bellandur, Bangalore - 560103`})]})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card address-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Address Information`})}),(0,f.jsxs)(`div`,{className:`address-card-grid`,children:[(0,f.jsxs)(`div`,{className:`address-card`,children:[(0,f.jsxs)(`div`,{className:`address-card-head`,children:[(0,f.jsx)(`strong`,{children:`Permanent Address`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`Permanent`})]}),(0,f.jsxs)(`ul`,{children:[(0,f.jsx)(`li`,{children:`123, Green Park Layout`}),(0,f.jsx)(`li`,{children:`Bellandur, Bangalore`}),(0,f.jsx)(`li`,{children:`Karnataka - 560103`}),(0,f.jsx)(`li`,{children:`India`})]})]}),(0,f.jsxs)(`div`,{className:`address-card current-address-card`,children:[(0,f.jsxs)(`div`,{className:`address-card-head`,children:[(0,f.jsx)(`strong`,{children:`Current Address`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`Same as Permanent`})]}),(0,f.jsxs)(`div`,{className:`current-address-copy`,children:[(0,f.jsx)(`strong`,{children:`Same as Permanent Address`}),(0,f.jsx)(`span`,{children:`123, Green Park Layout, Bellandur, Bangalore - 560103, Karnataka, India`})]}),(0,f.jsx)(`small`,{children:`Marked as same as permanent address`})]})]})]})]})]})})}function qe(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-employment-info`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`,children:`S`}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsxs)(`div`,{className:`payroll-breadcrumbs`,children:[(0,f.jsx)(`span`,{children:`Profile`}),(0,f.jsx)(`span`,{children:`/`}),(0,f.jsx)(`strong`,{children:`Employment Info`})]}),(0,f.jsx)(`header`,{className:`payroll-portal-header personal-info-header`,children:(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Employment Information`}),(0,f.jsx)(`p`,{children:`View your employment details and organizational information.`})]})}),(0,f.jsxs)(`section`,{className:`employee-card personal-profile-card`,children:[(0,f.jsxs)(`div`,{className:`personal-profile-main`,children:[(0,f.jsx)(`div`,{className:`personal-profile-avatar`,children:`SJ`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`span`,{children:`sanjana@company.com  |  EMP12345`})]})]}),(0,f.jsxs)(`div`,{className:`personal-profile-meta-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Product Design`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Location`}),(0,f.jsx)(`strong`,{children:`Bangalore, India`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Date of Joining`}),(0,f.jsx)(`strong`,{children:`15 Jan 2022`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Manager`}),(0,f.jsx)(`strong`,{children:`David Wilson`})]})]})]}),(0,f.jsxs)(`section`,{className:`personal-info-grid employment-info-grid`,children:[(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Employment Details`})}),(0,f.jsxs)(`div`,{className:`personal-detail-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Employee ID`}),(0,f.jsx)(`strong`,{children:`EMP12345`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Employee Code`}),(0,f.jsx)(`strong`,{children:`UX-4589`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Employment Type`}),(0,f.jsx)(`strong`,{children:`Full-Time`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Designation`}),(0,f.jsx)(`strong`,{children:`Data Analyst`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Grade`}),(0,f.jsx)(`strong`,{children:`L3 Level 3`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Product Design`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Work Information`})}),(0,f.jsxs)(`div`,{className:`personal-detail-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Work Location`}),(0,f.jsx)(`strong`,{children:`Bangalore`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Office Type`}),(0,f.jsx)(`strong`,{children:`Hybrid`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Shift Timing`}),(0,f.jsx)(`strong`,{children:`9 AM - 6 PM`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Working Days`}),(0,f.jsx)(`strong`,{children:`Mon - Fri`})]}),(0,f.jsxs)(`div`,{className:`full-line`,children:[(0,f.jsx)(`span`,{children:`Time Zone`}),(0,f.jsx)(`strong`,{children:`IST - India Standard Time (UTC +5:30)`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`Reporting Structure`})}),(0,f.jsxs)(`div`,{className:`organization-card green-card`,children:[(0,f.jsx)(`strong`,{children:`David Wilson`}),(0,f.jsx)(`span`,{children:`Senior Design Manager`}),(0,f.jsx)(`em`,{children:`Manager`})]}),(0,f.jsxs)(`div`,{className:`personal-detail-grid compact-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Team Name`}),(0,f.jsx)(`strong`,{children:`Design Team`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Team Size`}),(0,f.jsx)(`strong`,{children:`8 Members`})]})]})]}),(0,f.jsxs)(`div`,{className:`employee-card personal-info-panel`,children:[(0,f.jsx)(`div`,{className:`employee-card-head`,children:(0,f.jsx)(`strong`,{children:`HR & Organization`})}),(0,f.jsxs)(`div`,{className:`organization-card pink-card`,children:[(0,f.jsx)(`strong`,{children:`Priya Sharma`}),(0,f.jsx)(`span`,{children:`HR Business Partner`}),(0,f.jsx)(`em`,{children:`HR Contact`})]}),(0,f.jsxs)(`div`,{className:`personal-detail-grid compact-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Business Unit`}),(0,f.jsx)(`strong`,{children:`Design & Experience`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Legal Entity`}),(0,f.jsx)(`strong`,{children:`XYZ Pvt Ltd`})]})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card timeline-panel`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Employment Timeline`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`3 Milestones`})]}),(0,f.jsxs)(`div`,{className:`timeline-list`,children:[(0,f.jsxs)(`div`,{className:`timeline-item`,children:[(0,f.jsx)(`div`,{className:`timeline-dot blue-dot`}),(0,f.jsxs)(`div`,{className:`timeline-copy`,children:[(0,f.jsx)(`strong`,{children:`Joined as UI/UX Designer`}),(0,f.jsx)(`span`,{children:`15 January 2022`}),(0,f.jsx)(`p`,{children:`Joined the Product Design team under David Wilson and was assigned to the Design & Experience BU.`})]})]}),(0,f.jsxs)(`div`,{className:`timeline-item`,children:[(0,f.jsx)(`div`,{className:`timeline-dot orange-dot`}),(0,f.jsxs)(`div`,{className:`timeline-copy`,children:[(0,f.jsx)(`strong`,{children:`Promoted to Senior UI/UX Designer`}),(0,f.jsx)(`span`,{children:`01 April 2023`}),(0,f.jsx)(`p`,{children:`Grade upgraded from L2 to L3. Annual performance cycle reward with 18% hike.`})]})]}),(0,f.jsxs)(`div`,{className:`timeline-item`,children:[(0,f.jsx)(`div`,{className:`timeline-dot green-dot`}),(0,f.jsxs)(`div`,{className:`timeline-copy`,children:[(0,f.jsx)(`strong`,{children:`Designation Updated - Data Analyst`}),(0,f.jsx)(`span`,{children:`01 April 2024`}),(0,f.jsx)(`p`,{children:`Designation officially updated. Team scope expanded to include reporting and analytics.`})]})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card documents-panel`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsx)(`strong`,{children:`Documents & Letters`}),(0,f.jsx)(`span`,{className:`mini-pill`,children:`4 Documents`})]}),(0,f.jsxs)(`div`,{className:`document-tile-grid`,children:[(0,f.jsxs)(`div`,{className:`document-tile`,children:[(0,f.jsx)(`strong`,{children:`Offer Letter`}),(0,f.jsx)(`span`,{children:`Issued: 10 Jan 2022`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Download`})]})]}),(0,f.jsxs)(`div`,{className:`document-tile`,children:[(0,f.jsx)(`strong`,{children:`Appointment Letter`}),(0,f.jsx)(`span`,{children:`Issued: 15 Jan 2022`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Download`})]})]}),(0,f.jsxs)(`div`,{className:`document-tile`,children:[(0,f.jsx)(`strong`,{children:`Promotion Letter`}),(0,f.jsx)(`span`,{children:`Issued: 01 Apr 2023`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Download`})]})]}),(0,f.jsxs)(`div`,{className:`document-tile`,children:[(0,f.jsx)(`strong`,{children:`Experience Letter`}),(0,f.jsx)(`span`,{children:`Issued: On Request`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`}),(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Download`})]})]})]})]})]})]})})}function Je(){return(0,f.jsx)(`div`,{className:`employee-page`,children:(0,f.jsxs)(`div`,{className:`payroll-portal-shell`,children:[Ce(`employee-payroll-bank-kyc`),(0,f.jsxs)(`main`,{className:`payroll-portal-main`,children:[(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar`,children:[(0,f.jsxs)(`label`,{className:`payroll-search`,children:[(0,f.jsx)(`span`,{"aria-hidden":`true`,children:`S`}),(0,f.jsx)(`input`,{type:`text`,placeholder:`Search anything...`})]}),(0,f.jsxs)(`div`,{className:`payroll-portal-toolbar-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`!`}),(0,f.jsx)(`button`,{type:`button`,className:`icon-chip`,children:`?`}),(0,f.jsxs)(`div`,{className:`payroll-portal-user`,children:[_profileAction(`S`),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`span`,{children:`Data Analyst`})]})]})]})]}),(0,f.jsxs)(`div`,{className:`payroll-breadcrumbs`,children:[(0,f.jsx)(`span`,{children:`Profile`}),(0,f.jsx)(`span`,{children:`/`}),(0,f.jsx)(`strong`,{children:`Bank & KYC`})]}),(0,f.jsxs)(`header`,{className:`payroll-portal-header personal-info-header`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h1`,{children:`Bank & KYC Details`}),(0,f.jsx)(`p`,{children:`Manage your bank account and identity verification documents.`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,children:`Edit Details`})]}),(0,f.jsxs)(`section`,{className:`employee-card personal-profile-card`,children:[(0,f.jsxs)(`div`,{className:`personal-profile-main`,children:[(0,f.jsx)(`div`,{className:`personal-profile-avatar`,children:`SJ`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Sanjana`}),(0,f.jsx)(`p`,{children:`Data Analyst`}),(0,f.jsx)(`span`,{children:`sanjana@company.com  |  EMP12345`})]})]}),(0,f.jsxs)(`div`,{className:`personal-profile-meta-grid`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Product Design`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Location`}),(0,f.jsx)(`strong`,{children:`Bangalore, India`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Date of Joining`}),(0,f.jsx)(`strong`,{children:`15 Jan 2022`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Manager`}),(0,f.jsx)(`strong`,{children:`David Wilson`})]})]})]}),(0,f.jsxs)(`section`,{className:`employee-card bank-card-panel`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Bank Account Details`}),(0,f.jsx)(`p`,{className:`payroll-card-caption`,children:`Primary bank account linked for salary credit`})]}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Edit`})]}),(0,f.jsxs)(`div`,{className:`bank-info-table`,children:[(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Account Holder`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Bank Name`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Account Number`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`IFSC Code`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Branch`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Account Type`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Status`}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`Sanjana`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`HDFC Bank`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`**** **** 1234`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`HDFC0001234`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`Koramangala, Bangalore`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`Savings`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`span`,{className:`task-status done`,children:`Verified`})})]})]}),(0,f.jsxs)(`section`,{className:`employee-card kyc-panel`,children:[(0,f.jsxs)(`div`,{className:`employee-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`KYC Documents`}),(0,f.jsx)(`p`,{className:`payroll-card-caption`,children:`Identity verification documents for payroll & compliance`})]}),(0,f.jsxs)(`div`,{className:`kyc-status-group`,children:[(0,f.jsx)(`span`,{className:`task-status done`,children:`1 Verified`}),(0,f.jsx)(`span`,{className:`task-status progress`,children:`1 Pending`})]})]}),(0,f.jsxs)(`div`,{className:`kyc-table`,children:[(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Document Type`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Number`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Status`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Uploaded On`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Verified On`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Action`}),(0,f.jsx)(`div`,{className:`bank-table-head`,children:`Remarks`}),(0,f.jsxs)(`div`,{className:`bank-table-cell`,children:[(0,f.jsx)(`strong`,{children:`Aadhaar Card`}),(0,f.jsx)(`small`,{children:`Govt. Identity`})]}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`**** **** 5678`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`span`,{className:`task-status done`,children:`Verified`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`10 Jan 2023`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`10 Jan 2023`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`View`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsxs)(`div`,{className:`bank-table-cell`,children:[(0,f.jsx)(`strong`,{children:`PAN Card`}),(0,f.jsx)(`small`,{children:`Tax Identity`})]}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`*****1234A`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`span`,{className:`task-status progress`,children:`Pending`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Upload`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`Pending Verification`})}),(0,f.jsxs)(`div`,{className:`bank-table-cell`,children:[(0,f.jsx)(`strong`,{children:`Passport`}),(0,f.jsx)(`small`,{children:`Travel Document`})]}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`span`,{className:`task-status wait`,children:`Not Uploaded`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Upload`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsxs)(`div`,{className:`bank-table-cell`,children:[(0,f.jsx)(`strong`,{children:`Driving License`}),(0,f.jsx)(`small`,{children:`Govt. Photo ID`})]}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`span`,{className:`task-status wait`,children:`Not Uploaded`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`button`,{type:`button`,className:`time-link-btn`,children:`Upload`})}),(0,f.jsx)(`div`,{className:`bank-table-cell`,children:(0,f.jsx)(`strong`,{children:`"`})})]}),(0,f.jsx)(`div`,{className:`kyc-note`,children:`Please ensure your documents are up to date to ensure smooth payroll processing and compliance.`})]})]})]})})}function Ye(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`welcome-strip`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h2`,{children:`Welcome back, Sanjana!`}),(0,f.jsx)(`p`,{children:`You're making great progress. Keep going, your first day is almost ready for day one.`})]}),(0,f.jsx)(`div`,{className:`start-badge`,children:`Start Date: July 28, 2025`})]}),(0,f.jsxs)(`section`,{className:`dashboard-card journey-card`,children:[(0,f.jsxs)(`div`,{className:`journey-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{className:`mini-pill`,children:`In Progress`}),(0,f.jsx)(`h3`,{children:`Onboarding Journey`}),(0,f.jsx)(`p`,{children:`Complete all steps before your start date.`})]}),(0,f.jsxs)(`div`,{className:`journey-score`,children:[(0,f.jsx)(`strong`,{children:`3`}),(0,f.jsx)(`span`,{children:`/ 7 steps completed`})]})]}),(0,f.jsxs)(`div`,{className:`progress-row`,children:[(0,f.jsxs)(`div`,{className:`progress-labels`,children:[(0,f.jsx)(`span`,{children:`Overall Progress`}),(0,f.jsx)(`span`,{children:`43%`})]}),(0,f.jsx)(`div`,{className:`progress-track`,children:(0,f.jsx)(`div`,{className:`progress-fill`})})]}),(0,f.jsxs)(`div`,{className:`step-strip`,children:[(0,f.jsx)(`span`,{children:`Profile`}),(0,f.jsx)(`span`,{children:`ID Verify`}),(0,f.jsx)(`span`,{children:`Contract`}),(0,f.jsx)(`span`,{className:`active`,children:`Tax Forms`}),(0,f.jsx)(`span`,{children:`Benefits`}),(0,f.jsx)(`span`,{children:`IT Setup`}),(0,f.jsx)(`span`,{children:`Orientation`})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn dashboard-btn`,onClick:()=>t(`candidate-onboarding`),children:`Continue Onboarding`})]}),(0,f.jsxs)(`section`,{className:`dashboard-card current-step-card`,children:[(0,f.jsxs)(`div`,{className:`current-step-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h3`,{children:`Current Step: Tax Forms`}),(0,f.jsx)(`p`,{children:`Please complete and submit your W-4 and state tax withholding forms. These are required before your first paycheck is processed.`})]}),(0,f.jsx)(`span`,{className:`action-pill`,children:`Action Required`})]}),(0,f.jsxs)(`div`,{className:`current-step-foot`,children:[(0,f.jsx)(`span`,{children:`Estimated time: 10 minutes`}),(0,f.jsx)(`span`,{children:`Due in 4 days`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Fill Out`})]})]}),(0,f.jsxs)(`section`,{className:`dashboard-card tasks-card`,children:[(0,f.jsx)(`h3`,{children:`My Tasks`}),(0,f.jsxs)(`div`,{className:`task-row complete`,children:[(0,f.jsxs)(`div`,{className:`task-copy`,children:[(0,f.jsx)(`strong`,{children:`Profile Setup`}),(0,f.jsx)(`p`,{children:`Personal information and emergency contacts`})]}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Completed`})]}),(0,f.jsxs)(`div`,{className:`task-row complete`,children:[(0,f.jsxs)(`div`,{className:`task-copy`,children:[(0,f.jsx)(`strong`,{children:`Identity Verification`}),(0,f.jsx)(`p`,{children:`Government ID and background check`})]}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Completed`})]}),(0,f.jsxs)(`div`,{className:`task-row complete`,children:[(0,f.jsxs)(`div`,{className:`task-copy`,children:[(0,f.jsx)(`strong`,{children:`Employment Contracts`}),(0,f.jsx)(`p`,{children:`Review offer and sign required docs`})]}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Completed`})]}),(0,f.jsxs)(`div`,{className:`task-row active`,children:[(0,f.jsxs)(`div`,{className:`task-copy`,children:[(0,f.jsx)(`strong`,{children:`Tax Forms`}),(0,f.jsx)(`p`,{children:`W-4 and state withholding forms`})]}),(0,f.jsx)(`span`,{className:`task-status progress`,children:`In Progress`})]}),(0,f.jsxs)(`div`,{className:`task-row pending`,children:[(0,f.jsxs)(`div`,{className:`task-copy`,children:[(0,f.jsx)(`strong`,{children:`Benefits Enrollment`}),(0,f.jsx)(`p`,{children:`Choose your health and retirement plan`})]}),(0,f.jsx)(`span`,{className:`task-status wait`,children:`Pending`})]}),(0,f.jsxs)(`button`,{type:`button`,className:`task-row pending task-button`,onClick:()=>t(`candidate-offer-status`),children:[(0,f.jsxs)(`div`,{className:`task-copy`,children:[(0,f.jsx)(`strong`,{children:`My Offer Status`}),(0,f.jsx)(`p`,{children:`Device preferences and software access`})]}),(0,f.jsx)(`span`,{className:`task-status wait`,children:`Pending`})]})]}),(0,f.jsxs)(`footer`,{className:`candidate-footer`,children:[(0,f.jsx)(`span`,{children:`(c) 2025 HRMS. All rights reserved.`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`a`,{href:`/`,children:`Privacy Policy`}),(0,f.jsx)(`a`,{href:`/`,children:`Terms of Use`}),(0,f.jsx)(`a`,{href:`/`,children:`Contact Support`})]})]})]})})}function Xe(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step active`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`wizard-card`,children:[(0,f.jsxs)(`div`,{className:`wizard-card-head`,children:[(0,f.jsx)(`h3`,{children:`Step 1: Personal Details`}),(0,f.jsx)(`p`,{children:`Enter your basic identification information.`})]}),(0,f.jsxs)(`div`,{className:`profile-upload`,children:[(0,f.jsx)(`div`,{className:`profile-circle`,children:`U`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Profile Photo`}),(0,f.jsx)(`p`,{children:`Upload a professional headshot, JPG, PNG or GIF. Max size of 5MB.`}),(0,f.jsx)(`button`,{type:`button`,className:`upload-link`,children:`Upload Photo`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-form-grid`,children:[(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`First Name`}),(0,f.jsx)(`input`,{defaultValue:`Sarah`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Middle Name (Optional)`}),(0,f.jsx)(`input`,{placeholder:`Enter middle name`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Last Name`}),(0,f.jsx)(`input`,{defaultValue:`Johnson`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Email Address`}),(0,f.jsx)(`input`,{defaultValue:`sarah.johnson@email.com`,type:`email`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Phone Number`}),(0,f.jsx)(`input`,{defaultValue:`+1 (555) 248-7391`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Date of Birth`}),(0,f.jsx)(`input`,{defaultValue:`04 / 12 / 1990`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Gender`}),(0,f.jsxs)(`select`,{defaultValue:`female`,children:[(0,f.jsx)(`option`,{value:`female`,children:`Female`}),(0,f.jsx)(`option`,{value:`male`,children:`Male`}),(0,f.jsx)(`option`,{value:`other`,children:`Other`})]})]})]})]}),(0,f.jsxs)(`footer`,{className:`wizard-footer`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn muted-btn`,children:`Back`}),(0,f.jsx)(`span`,{children:`Step 1 of 7`}),(0,f.jsxs)(`div`,{className:`wizard-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`candidate-onboarding-step2`),children:`Next`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary ghost-save`,children:`Save Changes`})]})]})]})]})})}function Ze(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step active`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`wizard-card`,children:[(0,f.jsxs)(`div`,{className:`wizard-card-head split-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h3`,{children:`Step 2: Address History`}),(0,f.jsx)(`p`,{children:`Provide your current and previous addresses with dates.`})]}),(0,f.jsx)(`span`,{className:`head-badge`,children:`List all addresses from the last 5 years`})]}),(0,f.jsxs)(`div`,{className:`address-history`,children:[(0,f.jsxs)(`div`,{className:`address-block`,children:[(0,f.jsx)(`div`,{className:`address-marker`,children:`1`}),(0,f.jsxs)(`div`,{className:`address-content`,children:[(0,f.jsxs)(`div`,{className:`address-topline`,children:[(0,f.jsx)(`span`,{className:`mini-pill solid-pill`,children:`Address 1`}),(0,f.jsx)(`span`,{className:`address-label`,children:`Current Address`})]}),(0,f.jsxs)(`div`,{className:`address-grid`,children:[(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Address Type`}),(0,f.jsxs)(`select`,{defaultValue:`current`,children:[(0,f.jsx)(`option`,{value:`current`,children:`Current`}),(0,f.jsx)(`option`,{value:`permanent`,children:`Permanent`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field upload-field`,children:[(0,f.jsx)(`label`,{children:`Upload Proof`}),(0,f.jsxs)(`div`,{className:`upload-drop`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Click to upload or drag & drop`}),(0,f.jsx)(`p`,{children:`PDF, JPG, PNG up to 5 MB`})]}),(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn`,children:`Browse File`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`Full Address`}),(0,f.jsx)(`input`,{defaultValue:`42, Maple Street, Apt 3B`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`City`}),(0,f.jsx)(`input`,{defaultValue:`San Francisco`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`State`}),(0,f.jsx)(`select`,{defaultValue:`california`,children:(0,f.jsx)(`option`,{value:`california`,children:`California`})})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`PIN / ZIP Code`}),(0,f.jsx)(`input`,{defaultValue:`94102`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Date Range`}),(0,f.jsx)(`input`,{defaultValue:`03 / 01 / 2022`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`\xA0`}),(0,f.jsxs)(`div`,{className:`date-inline`,children:[(0,f.jsx)(`span`,{className:`date-arrow`,children:`'`}),(0,f.jsx)(`input`,{placeholder:`Present`,type:`text`})]})]})]})]})]}),(0,f.jsxs)(`div`,{className:`address-block`,children:[(0,f.jsx)(`div`,{className:`address-marker secondary`,children:`2`}),(0,f.jsxs)(`div`,{className:`address-content`,children:[(0,f.jsxs)(`div`,{className:`address-topline`,children:[(0,f.jsx)(`span`,{className:`mini-pill lavender-pill`,children:`Address 2`}),(0,f.jsx)(`button`,{type:`button`,className:`remove-link`,children:`Remove`})]}),(0,f.jsxs)(`div`,{className:`address-grid`,children:[(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Address Type`}),(0,f.jsxs)(`select`,{defaultValue:`permanent`,children:[(0,f.jsx)(`option`,{value:`permanent`,children:`Permanent`}),(0,f.jsx)(`option`,{value:`current`,children:`Current`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field upload-field`,children:[(0,f.jsx)(`label`,{children:`Upload Proof`}),(0,f.jsxs)(`div`,{className:`upload-drop`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Click to upload or drag & drop`}),(0,f.jsx)(`p`,{children:`PDF, JPG, PNG up to 5 MB`})]}),(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn`,children:`Browse File`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`Full Address`}),(0,f.jsx)(`input`,{placeholder:`e.g. 12, Oak Avenue, Suite 100`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`City`}),(0,f.jsx)(`input`,{placeholder:`e.g. Austin`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`State`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select state...`}),(0,f.jsx)(`option`,{value:`texas`,children:`Texas`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`PIN / ZIP Code`}),(0,f.jsx)(`input`,{placeholder:`e.g. 73301`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Date Range`}),(0,f.jsx)(`input`,{placeholder:`mm/dd/yyyy`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`\xA0`}),(0,f.jsxs)(`div`,{className:`date-inline`,children:[(0,f.jsx)(`span`,{className:`date-arrow`,children:`'`}),(0,f.jsx)(`input`,{placeholder:`mm/dd/yyyy`,type:`text`})]})]})]})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`add-address-btn`,children:`Add Another Address`})]})]}),(0,f.jsxs)(`footer`,{className:`wizard-footer`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn muted-btn`,onClick:()=>t(`candidate-onboarding`),children:`Back`}),(0,f.jsx)(`span`,{children:`Step 2 of 7`}),(0,f.jsxs)(`div`,{className:`wizard-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`candidate-onboarding-step3`),children:`Next`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary ghost-save`,children:`Save Changes`})]})]})]})]})})}function Qe(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step active`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`wizard-card`,children:[(0,f.jsxs)(`div`,{className:`wizard-card-head split-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h3`,{children:`Step 3: Education Details`}),(0,f.jsx)(`p`,{children:`Add your educational qualifications from the most recent to oldest.`})]}),(0,f.jsx)(`span`,{className:`head-badge`,children:`Include all levels of education`})]}),(0,f.jsxs)(`div`,{className:`education-wrap`,children:[(0,f.jsxs)(`div`,{className:`education-block complete`,children:[(0,f.jsx)(`div`,{className:`address-marker education-marker`,children:`1`}),(0,f.jsxs)(`div`,{className:`education-content`,children:[(0,f.jsxs)(`div`,{className:`address-topline`,children:[(0,f.jsx)(`div`,{className:`education-pills`,children:(0,f.jsx)(`span`,{className:`mini-pill success-pill`,children:`Education 1`})}),(0,f.jsxs)(`div`,{className:`education-actions`,children:[(0,f.jsx)(`span`,{className:`task-status done`,children:`Completed`}),(0,f.jsx)(`button`,{type:`button`,className:`edit-link`,children:`Edit`}),(0,f.jsx)(`button`,{type:`button`,className:`remove-link`,children:`Remove`})]})]}),(0,f.jsxs)(`div`,{className:`education-summary-card`,children:[(0,f.jsx)(`strong`,{children:`Bachelor of Technology (B.Tech)`}),(0,f.jsx)(`p`,{children:`Indian Institute of Technology, Bombay`}),(0,f.jsxs)(`div`,{className:`education-meta`,children:[(0,f.jsx)(`span`,{children:`Mumbai University`}),(0,f.jsx)(`span`,{children:`Year of Passing: 2021`}),(0,f.jsx)(`span`,{children:`CGPA: 8.7 / 10`})]}),(0,f.jsx)(`span`,{className:`degree-badge`,children:`Undergraduate`})]})]})]}),(0,f.jsxs)(`div`,{className:`education-block`,children:[(0,f.jsx)(`div`,{className:`address-marker secondary education-marker`,children:`2`}),(0,f.jsxs)(`div`,{className:`education-content`,children:[(0,f.jsxs)(`div`,{className:`address-topline`,children:[(0,f.jsxs)(`div`,{className:`education-pills`,children:[(0,f.jsx)(`span`,{className:`mini-pill solid-pill`,children:`Education 2`}),(0,f.jsx)(`span`,{className:`mini-pill current-pill`,children:`Currently Adding`})]}),(0,f.jsx)(`button`,{type:`button`,className:`remove-link`,children:`Remove`})]}),(0,f.jsx)(`div`,{className:`education-form-card`,children:(0,f.jsxs)(`div`,{className:`education-grid`,children:[(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Level of Education`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select level...`}),(0,f.jsx)(`option`,{value:`intermediate`,children:`Intermediate`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Degree / Qualification Name`}),(0,f.jsx)(`input`,{placeholder:`e.g. B.Sc. Computer Science, HSC`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`School / University Name`}),(0,f.jsx)(`input`,{placeholder:`e.g. Delhi Public School, Anna University`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Board / University`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select board/university...`}),(0,f.jsx)(`option`,{value:`cbse`,children:`CBSE`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Year of Passing`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select year...`}),(0,f.jsx)(`option`,{value:`2020`,children:`2020`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Percentage / CGPA`}),(0,f.jsxs)(`div`,{className:`inline-field-group`,children:[(0,f.jsx)(`input`,{placeholder:`e.g. 8.5 or 87`,type:`text`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Type`}),(0,f.jsx)(`option`,{value:`cgpa`,children:`CGPA`})]})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Mode of Study`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select mode...`}),(0,f.jsx)(`option`,{value:`full-time`,children:`Full Time`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`Upload Marksheet / Certificate (Optional)`}),(0,f.jsxs)(`div`,{className:`upload-drop`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Click to upload or drag & drop`}),(0,f.jsx)(`p`,{children:`PDF, JPG, PNG up to 5 MB`})]}),(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn`,children:`Browse File`})]})]})]})})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`add-address-btn`,children:`Add Another Education`})]})]}),(0,f.jsxs)(`footer`,{className:`wizard-footer`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn muted-btn`,onClick:()=>t(`candidate-onboarding-step2`),children:`Back`}),(0,f.jsx)(`span`,{children:`Step 3 of 7`}),(0,f.jsxs)(`div`,{className:`wizard-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`candidate-onboarding-step4`),children:`Next`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary ghost-save`,children:`Save Changes`})]})]})]})]})})}function $e(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step active`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`wizard-card`,children:[(0,f.jsxs)(`div`,{className:`wizard-card-head split-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h3`,{children:`Step 4: Work Experience`}),(0,f.jsx)(`p`,{children:`Tell us about your professional background and work history.`})]}),(0,f.jsx)(`span`,{className:`head-badge`,children:`List most recent experience first`})]}),(0,f.jsxs)(`div`,{className:`experience-wrap`,children:[(0,f.jsxs)(`div`,{className:`experience-toggle`,children:[(0,f.jsx)(`button`,{type:`button`,className:`toggle-chip`,children:`Fresher`}),(0,f.jsx)(`button`,{type:`button`,className:`toggle-chip active`,children:`Experienced`})]}),(0,f.jsxs)(`div`,{className:`experience-banner`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Experienced Professional`}),(0,f.jsx)(`p`,{children:`Please add all relevant work experiences. Start with your most recent position.`})]}),(0,f.jsx)(`span`,{className:`head-badge subtle-badge`,children:`Selected`})]}),(0,f.jsxs)(`div`,{className:`education-block complete`,children:[(0,f.jsx)(`div`,{className:`address-marker education-marker`,children:`1`}),(0,f.jsxs)(`div`,{className:`education-content`,children:[(0,f.jsxs)(`div`,{className:`address-topline`,children:[(0,f.jsx)(`div`,{className:`education-pills`,children:(0,f.jsx)(`span`,{className:`mini-pill success-pill`,children:`Experience 1`})}),(0,f.jsxs)(`div`,{className:`education-actions`,children:[(0,f.jsx)(`span`,{className:`task-status done`,children:`Completed`}),(0,f.jsx)(`button`,{type:`button`,className:`edit-link`,children:`Edit`}),(0,f.jsx)(`button`,{type:`button`,className:`remove-link`,children:`Remove`})]})]}),(0,f.jsxs)(`div`,{className:`education-summary-card`,children:[(0,f.jsx)(`strong`,{children:`Senior Software Engineer`}),(0,f.jsx)(`p`,{children:`Infosys Technologies Ltd.`}),(0,f.jsxs)(`div`,{className:`education-meta`,children:[(0,f.jsx)(`span`,{children:`Jan 2020 - Mar 2023`}),(0,f.jsx)(`span`,{children:`3 yrs 2 mos`}),(0,f.jsx)(`span`,{children:`Bangalore, India`})]}),(0,f.jsx)(`span`,{className:`degree-badge success-pill`,children:`Previous Role`})]})]})]}),(0,f.jsxs)(`div`,{className:`education-block`,children:[(0,f.jsx)(`div`,{className:`address-marker secondary education-marker`,children:`2`}),(0,f.jsxs)(`div`,{className:`education-content`,children:[(0,f.jsxs)(`div`,{className:`address-topline`,children:[(0,f.jsxs)(`div`,{className:`education-pills`,children:[(0,f.jsx)(`span`,{className:`mini-pill solid-pill`,children:`Experience 2`}),(0,f.jsx)(`span`,{className:`mini-pill current-pill`,children:`Currently Adding`})]}),(0,f.jsx)(`button`,{type:`button`,className:`remove-link`,children:`Remove`})]}),(0,f.jsx)(`div`,{className:`education-form-card`,children:(0,f.jsxs)(`div`,{className:`experience-grid`,children:[(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Company Name`}),(0,f.jsx)(`input`,{placeholder:`e.g. Tata Consultancy Services`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Job Title`}),(0,f.jsx)(`input`,{placeholder:`e.g. Software Engineer, Product Manager`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Employment Type`}),(0,f.jsxs)(`select`,{defaultValue:``,children:[(0,f.jsx)(`option`,{value:``,disabled:!0,children:`Select type...`}),(0,f.jsx)(`option`,{value:`full-time`,children:`Full Time`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Location`}),(0,f.jsx)(`input`,{placeholder:`e.g. Mumbai, India`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`Start Date`}),(0,f.jsx)(`input`,{placeholder:`mm/dd/yyyy`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field`,children:[(0,f.jsx)(`label`,{children:`End Date`}),(0,f.jsx)(`input`,{placeholder:`mm/dd/yyyy`,type:`text`})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`Key Responsibilities`}),(0,f.jsx)(`textarea`,{className:`wizard-textarea`,placeholder:`Describe your key responsibilities, achievements, and technologies used in this role...`,rows:`5`})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`Skills / Technologies Used (Optional)`}),(0,f.jsxs)(`div`,{className:`skills-box`,children:[(0,f.jsx)(`span`,{className:`skill-tag`,children:`React.js`}),(0,f.jsx)(`span`,{className:`skill-tag`,children:`Node.js`}),(0,f.jsx)(`span`,{className:`skill-tag`,children:`PostgreSQL`}),(0,f.jsx)(`input`,{className:`skill-input`,placeholder:`Add skill...`,type:`text`})]})]})]})})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`add-address-btn`,children:`Add More Experience`})]})]}),(0,f.jsxs)(`footer`,{className:`wizard-footer`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn muted-btn`,onClick:()=>t(`candidate-onboarding-step3`),children:`Back`}),(0,f.jsx)(`span`,{children:`Step 4 of 7`}),(0,f.jsxs)(`div`,{className:`wizard-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`candidate-onboarding-step5`),children:`Next`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary ghost-save`,children:`Save Changes`})]})]})]})]})})}function et(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step active`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`wizard-card`,children:[(0,f.jsxs)(`div`,{className:`wizard-card-head split-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h3`,{children:`Step 5: KYC Documents`}),(0,f.jsx)(`p`,{children:`Upload clear, legible copies of the required identity documents.`})]}),(0,f.jsx)(`span`,{className:`pending-badge`,children:`2 of 4 documents pending`})]}),(0,f.jsxs)(`div`,{className:`kyc-wrap`,children:[(0,f.jsxs)(`div`,{className:`secure-banner`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Secure Document Upload`}),(0,f.jsx)(`p`,{children:`All documents are encrypted and stored securely. Only authorised personnel can access your KYC files.`})]}),(0,f.jsxs)(`div`,{className:`secure-meta`,children:[(0,f.jsx)(`span`,{children:`256-bit SSL`}),(0,f.jsx)(`span`,{children:`GDPR Compliant`})]})]}),(0,f.jsxs)(`div`,{className:`kyc-grid`,children:[(0,f.jsxs)(`div`,{className:`doc-card success`,children:[(0,f.jsxs)(`div`,{className:`doc-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`PAN Card`}),(0,f.jsx)(`p`,{children:`Government-issued Tax ID`})]}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Uploaded`})]}),(0,f.jsxs)(`div`,{className:`doc-file ok`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`PAN_Card_Rajesh_Kumar.pdf`}),(0,f.jsx)(`p`,{children:`2.4 MB  |  Verified`})]}),(0,f.jsx)(`button`,{type:`button`,className:`icon-square`,children:`x`})]}),(0,f.jsxs)(`div`,{className:`doc-progress-line`,children:[(0,f.jsx)(`span`,{children:`Upload complete`}),(0,f.jsx)(`span`,{children:`100%`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill full`})}),(0,f.jsxs)(`div`,{className:`doc-types`,children:[(0,f.jsx)(`span`,{children:`Accepted:`}),(0,f.jsx)(`em`,{children:`PDF`}),(0,f.jsx)(`em`,{children:`JPG`}),(0,f.jsx)(`em`,{children:`PNG`})]})]}),(0,f.jsxs)(`div`,{className:`doc-card success`,children:[(0,f.jsxs)(`div`,{className:`doc-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Aadhaar Card`}),(0,f.jsx)(`p`,{children:`UIDAI Identity Document`})]}),(0,f.jsx)(`span`,{className:`task-status done`,children:`Uploaded`})]}),(0,f.jsxs)(`div`,{className:`doc-file review`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Aadhaar_Front_Back.jpg`}),(0,f.jsx)(`p`,{children:`1.8 MB  |  Under Review`})]}),(0,f.jsx)(`button`,{type:`button`,className:`icon-square`,children:`x`})]}),(0,f.jsxs)(`div`,{className:`doc-progress-line`,children:[(0,f.jsx)(`span`,{children:`Upload complete`}),(0,f.jsx)(`span`,{children:`100%`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill full`})}),(0,f.jsxs)(`div`,{className:`doc-types`,children:[(0,f.jsx)(`span`,{children:`Accepted:`}),(0,f.jsx)(`em`,{children:`PDF`}),(0,f.jsx)(`em`,{children:`JPG`}),(0,f.jsx)(`em`,{children:`PNG`})]})]}),(0,f.jsxs)(`div`,{className:`doc-card`,children:[(0,f.jsxs)(`div`,{className:`doc-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Passport`}),(0,f.jsx)(`p`,{children:`(optional)`})]}),(0,f.jsx)(`span`,{className:`task-status progress`,children:`Pending`})]}),(0,f.jsxs)(`div`,{className:`drop-zone`,children:[(0,f.jsx)(`span`,{className:`drop-icon`,children:`U`}),(0,f.jsx)(`strong`,{children:`Drag & Drop your file here`}),(0,f.jsx)(`p`,{children:`or browse to upload`}),(0,f.jsx)(`small`,{children:`Max size: 5 MB  |  Single page or multi-page`})]}),(0,f.jsxs)(`div`,{className:`doc-types end`,children:[(0,f.jsx)(`span`,{children:`Accepted:`}),(0,f.jsx)(`em`,{children:`PDF`}),(0,f.jsx)(`em`,{children:`JPG`}),(0,f.jsx)(`em`,{children:`PNG`}),(0,f.jsx)(`span`,{className:`required-copy`,children:`* Required`})]})]}),(0,f.jsxs)(`div`,{className:`doc-card`,children:[(0,f.jsxs)(`div`,{className:`doc-card-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Driving Licence`}),(0,f.jsx)(`p`,{children:`Address Proof (Optional)`})]}),(0,f.jsx)(`span`,{className:`task-status wait`,children:`Pending`})]}),(0,f.jsxs)(`div`,{className:`drop-zone`,children:[(0,f.jsx)(`span`,{className:`drop-icon`,children:`U`}),(0,f.jsx)(`strong`,{children:`Drag & Drop your file here`}),(0,f.jsx)(`p`,{children:`or browse to upload`}),(0,f.jsx)(`small`,{children:`Max size: 5 MB  |  Front side only`})]}),(0,f.jsxs)(`div`,{className:`doc-types end`,children:[(0,f.jsx)(`span`,{children:`Accepted:`}),(0,f.jsx)(`em`,{children:`PDF`}),(0,f.jsx)(`em`,{children:`JPG`}),(0,f.jsx)(`em`,{children:`PNG`}),(0,f.jsx)(`span`,{className:`optional-copy`,children:`Optional`})]})]})]}),(0,f.jsxs)(`div`,{className:`checklist-card`,children:[(0,f.jsxs)(`div`,{className:`checklist-head`,children:[(0,f.jsx)(`strong`,{children:`Document Checklist`}),(0,f.jsx)(`span`,{children:`2 / 3 required documents uploaded`})]}),(0,f.jsxs)(`div`,{className:`checklist-pills`,children:[(0,f.jsxs)(`span`,{className:`check-pill good`,children:[`PAN Card`,(0,f.jsx)(`br`,{}),`Verified`]}),(0,f.jsxs)(`span`,{className:`check-pill review`,children:[`Aadhaar`,(0,f.jsx)(`br`,{}),`Under Review`]}),(0,f.jsxs)(`span`,{className:`check-pill neutral`,children:[`Passport`,(0,f.jsx)(`br`,{}),`Optional`]}),(0,f.jsxs)(`span`,{className:`check-pill neutral`,children:[`DL`,(0,f.jsx)(`br`,{}),`Optional`]})]}),(0,f.jsxs)(`div`,{className:`doc-progress-line`,children:[(0,f.jsx)(`span`,{children:`Overall KYC Progress`}),(0,f.jsx)(`span`,{children:`67%`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill kyc`})})]}),(0,f.jsxs)(`div`,{className:`guideline-box`,children:[(0,f.jsx)(`strong`,{children:`Document Upload Guidelines`}),(0,f.jsxs)(`ul`,{children:[(0,f.jsx)(`li`,{children:`Ensure documents are clearly legible, unblurred, and fully visible within the frame.`}),(0,f.jsx)(`li`,{children:`Documents must not be expired. Only valid, government-issued originals are accepted.`}),(0,f.jsx)(`li`,{children:`File size must not exceed 5 MB per document. Supported formats: PDF, JPG, PNG.`})]})]})]})]}),(0,f.jsxs)(`footer`,{className:`wizard-footer`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn muted-btn`,onClick:()=>t(`candidate-onboarding-step2`),children:`Back`}),(0,f.jsx)(`span`,{children:`Step 5 of 7`}),(0,f.jsxs)(`div`,{className:`wizard-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`candidate-onboarding-step6`),children:`Next`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary ghost-save`,children:`Save Changes`})]})]})]})]})})}function tt(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step active`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`wizard-card`,children:[(0,f.jsxs)(`div`,{className:`wizard-card-head split-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h3`,{children:`Step 6: NDA Agreement`}),(0,f.jsx)(`p`,{children:`Please read the Non-Disclosure Agreement carefully and provide your digital signature.`})]}),(0,f.jsx)(`span`,{className:`head-badge`,children:`Legally Binding Document`})]}),(0,f.jsxs)(`div`,{className:`nda-wrap`,children:[(0,f.jsxs)(`div`,{className:`secure-banner`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Action Required`}),(0,f.jsx)(`p`,{children:`You must read the full NDA, check the agreement checkbox, and provide your digital signature before submitting your application.`})]}),(0,f.jsxs)(`div`,{className:`secure-meta`,children:[(0,f.jsx)(`span`,{children:`256-bit SSL`}),(0,f.jsx)(`span`,{children:`GDPR Compliant`})]})]}),(0,f.jsxs)(`div`,{className:`agreement-box`,children:[(0,f.jsxs)(`div`,{className:`agreement-top`,children:[(0,f.jsx)(`strong`,{children:`Non-Disclosure Agreement`}),(0,f.jsx)(`span`,{children:`Effective Date: January 1, 2025`})]}),(0,f.jsxs)(`div`,{className:`agreement-scroll`,children:[(0,f.jsx)(`h4`,{children:`NON-DISCLOSURE AGREEMENT`}),(0,f.jsx)(`p`,{children:`This Non-Disclosure Agreement ("Agreement") is entered into as of the date of electronic acceptance by the candidate and the recipient.`}),(0,f.jsx)(`h5`,{children:`1. Definition of Confidential Information`}),(0,f.jsx)(`p`,{children:`Confidential Information means any data or information that is proprietary to the Company and not generally known to the public, whether tangible or intangible.`}),(0,f.jsx)(`h5`,{children:`2. Obligations of Recipient`}),(0,f.jsx)(`p`,{children:`The Recipient agrees to hold the Confidential Information in strict confidence and not disclose such information to any third party.`}),(0,f.jsx)(`div`,{className:`scroll-note`,children:`Scroll to read the full agreement`})]})]}),(0,f.jsxs)(`label`,{className:`nda-check`,children:[(0,f.jsx)(`input`,{defaultChecked:!0,type:`checkbox`}),(0,f.jsxs)(`span`,{children:[(0,f.jsx)(`strong`,{children:`I have read and agree to the terms and conditions`}),(0,f.jsx)(`small`,{children:`By checking this box, you acknowledge that you have read, understood, and agree to be legally bound by the Non-Disclosure Agreement stated above.`})]})]}),(0,f.jsxs)(`div`,{className:`signature-card`,children:[(0,f.jsxs)(`div`,{className:`signature-head`,children:[(0,f.jsx)(`strong`,{children:`Digital Signature`}),(0,f.jsx)(`span`,{children:`* Required`})]}),(0,f.jsxs)(`div`,{className:`signature-pad`,children:[(0,f.jsx)(`div`,{className:`signature-icon`,children:`S`}),(0,f.jsx)(`strong`,{children:`Draw your signature here`}),(0,f.jsx)(`p`,{children:`Use your mouse or trackpad to sign`})]}),(0,f.jsxs)(`div`,{className:`signature-toolbar`,children:[(0,f.jsx)(`span`,{children:`Signature not yet provided`}),(0,f.jsxs)(`div`,{className:`signature-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn light-btn`,children:`Clear`}),(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn`,children:`Type Instead`})]})]}),(0,f.jsxs)(`div`,{className:`wizard-field full-span`,children:[(0,f.jsx)(`label`,{children:`Or type your full legal name as signature:`}),(0,f.jsx)(`input`,{placeholder:`e.g. Rajesh Kumar`,type:`text`})]})]}),(0,f.jsxs)(`div`,{className:`checklist-card`,children:[(0,f.jsx)(`div`,{className:`checklist-head`,children:(0,f.jsx)(`strong`,{children:`Agreement Summary`})}),(0,f.jsxs)(`div`,{className:`checklist-pills`,children:[(0,f.jsxs)(`span`,{className:`check-pill good`,children:[`NDA Read`,(0,f.jsx)(`br`,{}),`Completed`]}),(0,f.jsxs)(`span`,{className:`check-pill good`,children:[`Terms Agreed`,(0,f.jsx)(`br`,{}),`Accepted`]}),(0,f.jsxs)(`span`,{className:`check-pill review`,children:[`Signature`,(0,f.jsx)(`br`,{}),`Pending`]})]}),(0,f.jsxs)(`div`,{className:`doc-progress-line`,children:[(0,f.jsx)(`span`,{children:`NDA Completion`}),(0,f.jsx)(`span`,{children:`67%`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill kyc`})})]}),(0,f.jsxs)(`div`,{className:`guideline-box`,children:[(0,f.jsx)(`strong`,{children:`Legal Notice`}),(0,f.jsxs)(`ul`,{children:[(0,f.jsx)(`li`,{children:`By signing this NDA, you agree that this electronic signature constitutes a legally valid and binding signature.`}),(0,f.jsx)(`li`,{children:`A copy of the executed NDA will be sent to your registered email address upon submission.`}),(0,f.jsx)(`li`,{children:`This agreement is governed by applicable data protection laws and your confidentiality obligations begin immediately upon signing.`})]})]})]})]}),(0,f.jsxs)(`footer`,{className:`wizard-footer`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn muted-btn`,onClick:()=>t(`candidate-onboarding-step5`),children:`Back`}),(0,f.jsx)(`span`,{children:`Step 6 of 7`}),(0,f.jsxs)(`div`,{className:`wizard-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,onClick:()=>t(`candidate-onboarding-success`),children:`Next`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary ghost-save`,children:`Save Changes`})]})]})]})]})})}function nt(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`onboarding-page`,children:[(0,f.jsxs)(`div`,{className:`wizard-header`,children:[(0,f.jsx)(`h2`,{children:`Onboarding Wizard`}),(0,f.jsx)(`p`,{children:`Please complete all steps to finalize your profile setup.`})]}),(0,f.jsxs)(`div`,{className:`wizard-steps`,children:[(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`1`}),(0,f.jsx)(`label`,{children:`Personal`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`2`}),(0,f.jsx)(`label`,{children:`Address`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`3`}),(0,f.jsx)(`label`,{children:`Education`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`4`}),(0,f.jsx)(`label`,{children:`Experience`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`5`}),(0,f.jsx)(`label`,{children:`KYC`})]}),(0,f.jsxs)(`div`,{className:`wizard-step done`,children:[(0,f.jsx)(`span`,{children:`6`}),(0,f.jsx)(`label`,{children:`NDA`})]}),(0,f.jsxs)(`div`,{className:`wizard-step active done`,children:[(0,f.jsx)(`span`,{children:`7`}),(0,f.jsx)(`label`,{children:`Success`})]})]}),(0,f.jsxs)(`section`,{className:`success-panel`,children:[(0,f.jsxs)(`div`,{className:`success-orb`,children:[(0,f.jsx)(`div`,{className:`success-ring`}),(0,f.jsx)(`div`,{className:`success-core`,children:`OK`})]}),(0,f.jsx)(`h3`,{children:`Application Submitted Successfully!`}),(0,f.jsx)(`p`,{children:`Your application is being processed. You can track your status using the ID below.`}),(0,f.jsxs)(`div`,{className:`application-id-card`,children:[(0,f.jsx)(`span`,{children:`Application ID`}),(0,f.jsx)(`strong`,{children:`#ONB-882910`}),(0,f.jsx)(`small`,{children:`Submitted - Under Review`})]}),(0,f.jsxs)(`div`,{className:`status-cards`,children:[(0,f.jsxs)(`div`,{className:`status-card mint`,children:[(0,f.jsx)(`strong`,{children:`Confirmation Email Sent`}),(0,f.jsx)(`span`,{children:`Check your inbox`})]}),(0,f.jsxs)(`div`,{className:`status-card blue`,children:[(0,f.jsx)(`strong`,{children:`Processing Time`}),(0,f.jsx)(`span`,{children:`3-5 business days`})]}),(0,f.jsxs)(`div`,{className:`status-card lilac`,children:[(0,f.jsx)(`strong`,{children:`Status Notifications`}),(0,f.jsx)(`span`,{children:`Email & SMS alerts`})]})]}),(0,f.jsxs)(`div`,{className:`completion-card`,children:[(0,f.jsxs)(`div`,{className:`checklist-head`,children:[(0,f.jsx)(`strong`,{children:`All Steps Completed`}),(0,f.jsx)(`span`,{children:`7 / 7 Done`})]}),(0,f.jsxs)(`div`,{className:`doc-progress-line`,children:[(0,f.jsx)(`span`,{children:`Completion`}),(0,f.jsx)(`span`,{children:`100%`})]}),(0,f.jsx)(`div`,{className:`progress-track slim`,children:(0,f.jsx)(`div`,{className:`progress-fill full`})}),(0,f.jsxs)(`div`,{className:`completion-tags`,children:[(0,f.jsx)(`span`,{children:`Personal Info`}),(0,f.jsx)(`span`,{children:`Address`}),(0,f.jsx)(`span`,{children:`Education`}),(0,f.jsx)(`span`,{children:`Experience`}),(0,f.jsx)(`span`,{children:`KYC`}),(0,f.jsx)(`span`,{children:`NDA`})]})]}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn success-button`,onClick:()=>t(`candidate-dashboard`),children:`Go to Dashboard`}),(0,f.jsxs)(`div`,{className:`success-links`,children:[(0,f.jsx)(`button`,{type:`button`,className:`footer-button`,children:`Download NDA Copy`}),(0,f.jsx)(`button`,{type:`button`,className:`footer-button`,children:`Contact Support`})]})]}),(0,f.jsxs)(`footer`,{className:`candidate-footer success-footer`,children:[(0,f.jsx)(`span`,{children:`Candidate Portal`}),(0,f.jsx)(`span`,{children:`(c) 2025 Acme Corporation Pvt. Ltd.`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`a`,{href:`/`,children:`Privacy Policy`}),(0,f.jsx)(`a`,{href:`/`,children:`Terms of Use`}),(0,f.jsx)(`a`,{href:`/`,children:`256-bit SSL Secured`})]})]})]})]})})}function rt(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`offer-page`,children:[(0,f.jsx)(`div`,{className:`offer-breadcrumb`,children:`Dashboard / Offer Status`}),(0,f.jsxs)(`div`,{className:`offer-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h2`,{children:`My Offer Status`}),(0,f.jsx)(`p`,{children:`Track and manage all your job offers in one place. Review details, download letters, or take action.`})]}),(0,f.jsxs)(`div`,{className:`offer-head-actions`,children:[(0,f.jsx)(`span`,{className:`task-status done`,children:`Download`}),(0,f.jsx)(`span`,{className:`task-status progress`,children:`Rejected`})]})]}),(0,f.jsxs)(`section`,{className:`offer-card accepted`,children:[(0,f.jsxs)(`div`,{className:`offer-main`,children:[(0,f.jsxs)(`button`,{type:`button`,className:`offer-identity offer-identity-button`,onClick:()=>t(`candidate-offer-review`),children:[(0,f.jsx)(`div`,{className:`offer-avatar`,children:`N`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Senior Software Engineer`}),(0,f.jsx)(`p`,{children:`NovaTech Solutions Pvt. Ltd.  |  Bangalore, India  |  Full-time  |  Engineering`})]}),(0,f.jsx)(`span`,{className:`offer-pill accepted-pill`,children:`Accepted`})]}),(0,f.jsxs)(`div`,{className:`offer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`offer-btn reject`,children:`Reject`}),(0,f.jsx)(`button`,{type:`button`,className:`offer-btn download`,children:`Download`})]})]}),(0,f.jsxs)(`div`,{className:`offer-meta-grid`,children:[(0,f.jsxs)(`div`,{className:`meta-box mint`,children:[(0,f.jsx)(`span`,{children:`Annual CTC`}),(0,f.jsx)(`strong`,{children:`Rs  28,00,000`})]}),(0,f.jsxs)(`div`,{className:`meta-box`,children:[(0,f.jsx)(`span`,{children:`Joining Date`}),(0,f.jsx)(`strong`,{children:`1 Aug, 2025`})]}),(0,f.jsxs)(`div`,{className:`meta-box`,children:[(0,f.jsx)(`span`,{children:`Accepted On`}),(0,f.jsx)(`strong`,{children:`14 Jul, 2025`})]})]}),(0,f.jsx)(`div`,{className:`offer-note success-note`,children:`Your offer has been accepted. Your onboarding documents will be shared by your HR team soon.`})]}),(0,f.jsxs)(`section`,{className:`offer-card background-card`,children:[(0,f.jsxs)(`div`,{className:`journey-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{className:`mini-pill`,children:`In Progress`}),(0,f.jsx)(`h3`,{children:`Background Check`}),(0,f.jsx)(`p`,{children:`Criminal, employment & education verification`})]}),(0,f.jsxs)(`div`,{className:`journey-score`,children:[(0,f.jsx)(`strong`,{children:`60%`}),(0,f.jsx)(`span`,{children:`Step progress`})]})]}),(0,f.jsx)(`div`,{className:`progress-track offer-progress`,children:(0,f.jsx)(`div`,{className:`progress-fill offer-fill`})}),(0,f.jsxs)(`div`,{className:`offer-checks`,children:[(0,f.jsxs)(`span`,{className:`check-pill good`,children:[`Criminal Record`,(0,f.jsx)(`br`,{}),`Cleared`]}),(0,f.jsxs)(`span`,{className:`check-pill review`,children:[`Employment History`,(0,f.jsx)(`br`,{}),`Verifying...`]}),(0,f.jsxs)(`span`,{className:`check-pill neutral`,children:[`Education`,(0,f.jsx)(`br`,{}),`Queued`]})]}),(0,f.jsxs)(`div`,{className:`offer-alert`,children:[(0,f.jsx)(`strong`,{children:`Action Required`}),(0,f.jsx)(`p`,{children:`Please upload your last 3 employment reference letters to complete the employment history verification. This is needed before we can proceed.`}),(0,f.jsx)(`span`,{className:`action-pill`,children:`Due in 3 days`})]}),(0,f.jsxs)(`div`,{className:`offer-bottom-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`primary-btn upload-btn`,children:`Upload Documents & Resume Step`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Save for Later`})]})]}),(0,f.jsxs)(`div`,{className:`support-strip`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Need assistance with any of your offers?`}),(0,f.jsx)(`p`,{children:`Reach out to your dedicated HR coordinator for any queries or to negotiate terms.`})]}),(0,f.jsxs)(`div`,{className:`support-actions`,children:[(0,f.jsx)(`a`,{href:`/`,children:`hr@company.com`}),(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Contact HR`})]})]})]})]})})}function it(){return(0,f.jsx)(`div`,{className:`candidate-page`,children:(0,f.jsxs)(`div`,{className:`candidate-shell`,children:[(0,f.jsxs)(`header`,{className:`candidate-nav`,children:[(0,f.jsxs)(`div`,{className:`candidate-brand`,children:[(0,f.jsx)(`div`,{className:`brand-mark candidate-brand-mark`,children:`H`}),(0,f.jsx)(`span`,{children:`HRMS`})]}),(0,f.jsxs)(`nav`,{className:`candidate-tabs`,"aria-label":`Candidate sections`,children:[(0,f.jsx)(`a`,{className:`active`,href:`/`,children:`Dashboard`}),(0,f.jsx)(`a`,{href:`/`,children:`Documents`})]}),(0,f.jsxs)(`div`,{className:`candidate-user`,children:[(0,f.jsx)(`div`,{className:`avatar-badge`,children:userInitial}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:displayName}),(0,f.jsx)(`p`,{children:`Candidate`})]}),(0,f.jsx)(`button`,{type:`button`,className:`header-logout-btn`,onClick:v,children:`Logout`})]})]}),(0,f.jsxs)(`section`,{className:`offer-page`,children:[(0,f.jsx)(`div`,{className:`offer-breadcrumb`,children:`Dashboard / Offer Review`}),(0,f.jsxs)(`div`,{className:`offer-head`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`h2`,{children:`Review Your Offer`}),(0,f.jsx)(`p`,{children:`Please review the offer details and the offer letter carefully before taking action.`})]}),(0,f.jsx)(`div`,{className:`offer-head-actions`,children:(0,f.jsx)(`span`,{className:`task-status progress`,children:`Pending Review`})})]}),(0,f.jsxs)(`section`,{className:`offer-review-layout`,children:[(0,f.jsx)(`aside`,{className:`offer-review-sidebar`,children:(0,f.jsxs)(`div`,{className:`review-card`,children:[(0,f.jsxs)(`div`,{className:`review-card-head`,children:[(0,f.jsx)(`strong`,{children:`Offer Details`}),(0,f.jsx)(`span`,{children:`Issued on: 12 July, 2025`})]}),(0,f.jsxs)(`div`,{className:`review-role-box`,children:[(0,f.jsx)(`span`,{className:`mini-label`,children:`Position Offered`}),(0,f.jsx)(`strong`,{children:`Senior Software Engineer`}),(0,f.jsxs)(`div`,{className:`role-tags`,children:[(0,f.jsx)(`span`,{children:`Engineering`}),(0,f.jsx)(`span`,{children:`Full-time`})]})]}),(0,f.jsxs)(`div`,{className:`review-meta-list`,children:[(0,f.jsxs)(`div`,{className:`review-meta-item`,children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Engineering`})]}),(0,f.jsxs)(`div`,{className:`review-meta-item`,children:[(0,f.jsx)(`span`,{children:`Annual CTC`}),(0,f.jsx)(`strong`,{children:`Rs 28,00,000`})]}),(0,f.jsxs)(`div`,{className:`review-meta-item`,children:[(0,f.jsx)(`span`,{children:`Joining Date`}),(0,f.jsx)(`strong`,{children:`1 August, 2025`})]}),(0,f.jsxs)(`div`,{className:`review-meta-item`,children:[(0,f.jsx)(`span`,{children:`Reporting Manager`}),(0,f.jsx)(`strong`,{children:`Rohan Mehta`})]}),(0,f.jsxs)(`div`,{className:`review-meta-item`,children:[(0,f.jsx)(`span`,{children:`Work Location`}),(0,f.jsx)(`strong`,{children:`Bangalore, India`})]})]}),(0,f.jsxs)(`div`,{className:`offer-expiry`,children:[(0,f.jsx)(`strong`,{children:`Offer Expires Soon`}),(0,f.jsx)(`p`,{children:`This offer is valid until 25 July, 2025. Please respond before the deadline.`}),(0,f.jsx)(`div`,{className:`expiry-bar`,children:(0,f.jsx)(`div`,{className:`expiry-fill`})}),(0,f.jsx)(`span`,{children:`13 days left`})]})]})}),(0,f.jsx)(`div`,{className:`offer-review-main`,children:(0,f.jsxs)(`div`,{className:`review-document-card`,children:[(0,f.jsxs)(`div`,{className:`document-toolbar`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`Offer_Letter_AlexJohnson.pdf`}),(0,f.jsx)(`span`,{children:`2 pages  |  348 KB`})]}),(0,f.jsxs)(`div`,{className:`document-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn light-btn`,children:`100%`}),(0,f.jsx)(`button`,{type:`button`,className:`mini-upload-btn`,children:`Download`})]})]}),(0,f.jsx)(`div`,{className:`document-preview`,children:(0,f.jsxs)(`div`,{className:`document-paper`,children:[(0,f.jsxs)(`div`,{className:`paper-header`,children:[(0,f.jsx)(`div`,{className:`offer-avatar small`,children:`N`}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`strong`,{children:`NovaTech Solutions`}),(0,f.jsx)(`p`,{children:`123 Tech Park, Bangalore, Karnataka  |  560001`})]}),(0,f.jsxs)(`div`,{className:`paper-side`,children:[(0,f.jsx)(`span`,{children:`Date: 12 July, 2025`}),(0,f.jsx)(`span`,{children:`NTS-HR/2025/042`})]})]}),(0,f.jsx)(`h3`,{children:`LETTER OF OFFER`}),(0,f.jsx)(`p`,{children:`Dear ${displayName}, we are pleased to extend this offer of employment to you for the position of Senior Software Engineer in the Engineering Department at NovaTech Solutions Pvt. Ltd.`}),(0,f.jsxs)(`div`,{className:`paper-table`,children:[(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Position`}),(0,f.jsx)(`strong`,{children:`Senior Software Engineer`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Department`}),(0,f.jsx)(`strong`,{children:`Engineering`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Date of Joining`}),(0,f.jsx)(`strong`,{children:`1 August, 2025`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Annual CTC`}),(0,f.jsx)(`strong`,{children:`Rs 28,00,000`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Work Location`}),(0,f.jsx)(`strong`,{children:`Bangalore, India`})]}),(0,f.jsxs)(`div`,{children:[(0,f.jsx)(`span`,{children:`Employment Type`}),(0,f.jsx)(`strong`,{children:`Full-time, Permanent`})]})]})]})}),(0,f.jsxs)(`div`,{className:`document-footer`,children:[(0,f.jsxs)(`div`,{className:`action-required-line`,children:[(0,f.jsx)(`strong`,{children:`Action Required`}),(0,f.jsx)(`p`,{children:`Review the offer letter and accept, reject, or propose a new joining date.`})]}),(0,f.jsxs)(`div`,{className:`document-footer-actions`,children:[(0,f.jsx)(`button`,{type:`button`,className:`secondary-btn compact-btn`,children:`Propose New Joining Date`}),(0,f.jsx)(`button`,{type:`button`,className:`offer-btn reject`,children:`Reject Offer`}),(0,f.jsx)(`button`,{type:`button`,className:`primary-btn compact-primary`,children:`Accept Offer`})]})]})]})})]})]})]})})}


function _candidateOnboardingStep1() {
  const icon = (kind) => {
    if (kind === 'person') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4.5 16c.6-2.25 2.44-3.5 5.5-3.5s4.9 1.25 5.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'mail') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3.5 5.5h13v9h-13v-9Z" stroke="currentColor" strokeWidth="1.6" />
          <path d="m4.5 6.5 5.5 4 5.5-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    }
    if (kind === 'phone') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M6.2 3.8h2.3l.95 2.85-1.45 1.25c.8 1.55 2 2.75 3.55 3.55l1.25-1.45 2.85.95v2.3c0 .55-.45 1-1 1A10.65 10.65 0 0 1 4.2 4.8c0-.55.45-1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      )
    }
    if (kind === 'calendar') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5 4.5v2M15 4.5v2M4 7h12M4.5 5.5h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'gender') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="8" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10.3 9.7 15 5m-3 0h3v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 15.2V18m-1.4-1.4h2.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'photo') {
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4.5" y="6.5" width="15" height="11" rx="2.2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 14.5 10.4 12l2.3 2.2 2.8-3 2.5 3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9" cy="10" r="1.2" fill="currentColor" />
        </svg>
      )
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M8 4.5h6l4 4v11a1 1 0 0 1-1 1H8a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M14 4.5v4h4M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  const field = (label, name, type, required, placeholder, iconKind) => (
    <div className="wizard-field personal-field">
      <label>
        {label}
        {required ? <span> *</span> : null}
      </label>
      <div className="personal-input-wrap">
        <span className="personal-input-icon">{icon(iconKind)}</span>
        <input
          name={name}
          type={type}
          placeholder={placeholder ?? ''}
          onClick={type === 'date' ? event => event.currentTarget.showPicker?.() : undefined}
          onFocus={type === 'date' ? event => event.currentTarget.showPicker?.() : undefined}
        />
      </div>
    </div>
  )

  return (
    <div className="candidate-page">
      <div className="candidate-shell">
        <header className="candidate-nav">
          <div className="candidate-brand">
            <div className="brand-mark candidate-brand-mark">H</div>
            <span>HRMS</span>
          </div>
          <nav className="candidate-tabs" aria-label="Candidate sections">
            <a className="active" href="/">Dashboard</a>
            <a href="/">Documents</a>
          </nav>
          <div className="candidate-user">
            <div className="avatar-badge">{userInitial}</div>
            <div>
              <strong>{displayName}</strong>
              <p>Candidate</p>
            </div>
            <button type="button" className="header-logout-btn" onClick={v}>Logout</button>
          </div>
        </header>

        <section className="onboarding-page">
          <div className="wizard-header">
            <h2>Onboarding Wizard</h2>
            <p>Please complete all steps to finalize your profile setup.</p>
          </div>

          <div className="wizard-steps">
            <div className="wizard-step active"><span>1</span><label>Personal</label></div>
            <div className="wizard-step"><span>2</span><label>Address</label></div>
            <div className="wizard-step"><span>3</span><label>Education</label></div>
            <div className="wizard-step"><span>4</span><label>Experience</label></div>
            <div className="wizard-step"><span>5</span><label>KYC</label></div>
            <div className="wizard-step"><span>6</span><label>NDA</label></div>
            <div className="wizard-step"><span>7</span><label>Success</label></div>
          </div>

          <form className="wizard-card" onSubmit={n=>n.preventDefault()}>
            <div className="wizard-card-head">
              <div className="personal-card-head">
                <div className="personal-card-icon">{icon('photo')}</div>
                <div>
                  <h3>Step 1: Personal Details</h3>
                  <p>Enter your basic identification information.</p>
                </div>
              </div>
            </div>

            <div className="wizard-form-grid personal-details-grid" style={{ columnGap: '32px', rowGap: '20px' }}>
              <div className="personal-details-fields">
                {field('First Name', 'firstName', 'text', true, '', 'person')}
                {field('Middle Name', 'middleName', 'text', false, 'Optional', 'person')}
                {field('Last Name', 'lastName', 'text', true, '', 'person')}
                {field('Email Address', 'email', 'email', true, '', 'mail')}
                {field('Phone Number', 'phone', 'text', true, '', 'phone')}
                {field('Date of Birth', 'dateOfBirth', 'date', true, '', 'calendar')}
                <div className="wizard-field personal-field">
                  <label>Gender <span> *</span></label>
                  <div className="personal-input-wrap">
                    <span className="personal-input-icon">{icon('gender')}</span>
                    <select name="gender" defaultValue="">
                      <option value=""></option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="personal-details-uploads">
                <div className="wizard-field upload-field personal-upload-card">
                  <div className="upload-drop personal-upload-drop" onClick={() => photoInputRef.current?.click()} style={{ cursor: 'pointer' }}>
                    <input
                      type="file"
                      ref={photoInputRef}
                      style={{ display: 'none' }}
                      accept="image/*"
                      onChange={(ev) => setPhotoName(ev.target.files[0]?.name || '')}
                    />
                    <span className="personal-upload-icon photo">{icon('photo')}</span>
                    <strong>{photoName || 'Profile Photo'}</strong>
                    <p>{photoName ? 'File selected' : 'JPG, PNG or GIF. Max size 2MB.'}</p>
                    <button type="button" className="mini-upload-btn">{photoName ? 'Change Photo' : 'Upload Photo'}</button>
                  </div>
                </div>

                <div className="wizard-field upload-field personal-upload-card resume-card">
                  <div className="upload-drop personal-upload-drop resume-drop" onClick={() => resumeInputRef.current?.click()} style={{ cursor: 'pointer' }}>
                    <input
                      type="file"
                      ref={resumeInputRef}
                      style={{ display: 'none' }}
                      accept=".pdf,.doc,.docx"
                      onChange={(ev) => setResumeName(ev.target.files[0]?.name || '')}
                    />
                    <span className="personal-upload-icon resume">{icon('resume')}</span>
                    <strong>{resumeName || 'Resume / CV'}</strong>
                    <p>{resumeName ? 'File selected' : 'PDF or DOCX. Max size 5MB.'}</p>
                    <button type="button" className="mini-upload-btn">{resumeName ? 'Change Resume' : 'Upload Resume'}</button>
                  </div>
                </div>
              </div>
            </div>

            <footer className="wizard-footer">
              <button type="button" className="secondary-btn compact-btn muted-btn" onClick={() => _setView('candidate-dashboard')}>Back</button>
              <span>Step 1 of 7</span>
              <div className="wizard-footer-actions">
                <button type="button" className="ghost-save" onClick={() => _persistCurrentViewForm()}>Save Changes</button>
                <button type="button" className="primary-btn compact-primary" onClick={() => { _persistCurrentViewForm(); _setView('candidate-onboarding-step2'); }}>Next Step</button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    </div>
  )
}

function _candidateOnboardingStep2() {
  const [selectedState1, setSelectedState1] = l.useState('')
  const [selectedState2, setSelectedState2] = l.useState('')
  const stateOptions = [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Andaman and Nicobar Islands',
    'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi',
    'Jammu and Kashmir',
    'Ladakh',
    'Lakshadweep',
    'Puducherry',
  ]
  const cityOptionsByState = {
    'andhra-pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Kakinada', 'Nellore'],
    'arunachal-pradesh': ['Itanagar', 'Naharlagun', 'Tawang', 'Pasighat', 'Ziro'],
    'assam': ['Guwahati', 'Dibrugarh', 'Silchar', 'Jorhat', 'Tezpur'],
    'bihar': ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga'],
    'chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Jagdalpur'],
    'goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda'],
    'gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'],
    'haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Hisar'],
    'himachal-pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu'],
    'jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar'],
    'karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi'],
    'kerala': ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam'],
    'madhya-pradesh': ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain'],
    'maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad'],
    'manipur': ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur', 'Ukhrul'],
    'meghalaya': ['Shillong', 'Tura', 'Jowai', 'Nongpoh', 'Baghmara'],
    'mizoram': ['Aizawl', 'Lunglei', 'Champhai', 'Saiha', 'Kolasib'],
    'nagaland': ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Wokha'],
    'odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur', 'Puri'],
    'punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala'],
    'rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer'],
    'sikkim': ['Gangtok', 'Namchi', 'Geyzing', 'Mangan', 'Rangpo'],
    'tamil-nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem'],
    'telangana': ['Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad', 'Khammam'],
    'tripura': ['Agartala', 'Udaipur', 'Dharmanagar', 'Kailashahar', 'Belonia'],
    'uttar-pradesh': ['Lucknow', 'Kanpur', 'Noida', 'Varanasi', 'Agra'],
    'uttarakhand': ['Dehradun', 'Haridwar', 'Haldwani', 'Roorkee', 'Nainital'],
    'west-bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol'],
    'andaman-and-nicobar-islands': ['Port Blair', 'Diglipur', 'Mayabunder', 'Rangat', 'Car Nicobar'],
    'chandigarh': ['Chandigarh'],
    'dadra-and-nagar-haveli-and-daman-and-diu': ['Daman', 'Diu', 'Silvassa'],
    'delhi': ['New Delhi', 'North Delhi', 'South Delhi', 'Dwarka', 'Rohini'],
    'jammu-and-kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Pulwama'],
    'ladakh': ['Leh', 'Kargil', 'Diskit', 'Nyoma', 'Zanskar'],
    'lakshadweep': ['Kavaratti', 'Agatti', 'Amini', 'Andrott', 'Minicoy'],
    'puducherry': ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
  }
  const cityOptions1 = cityOptionsByState[selectedState1] ?? []
  const cityOptions2 = cityOptionsByState[selectedState2] ?? []

  return (
    <div className="candidate-page">
      <div className="candidate-shell">
        <header className="candidate-nav">
          <div className="candidate-brand">
            <div className="brand-mark candidate-brand-mark">H</div>
            <span>HRMS</span>
          </div>
          <nav className="candidate-tabs" aria-label="Candidate sections">
            <a className="active" href="/">Dashboard</a>
            <a href="/">Documents</a>
          </nav>
          <div className="candidate-user">
            <div className="avatar-badge">{userInitial}</div>
            <div>
              <strong>{displayName}</strong>
              <p>Candidate</p>
            </div>
            <button type="button" className="header-logout-btn" onClick={v}>Logout</button>
          </div>
        </header>

        <section className="onboarding-page">
          <div className="wizard-header">
            <h2>Onboarding Wizard</h2>
            <p>Please complete all steps to finalize your profile setup.</p>
          </div>

          <div className="wizard-steps">
            <div className="wizard-step done"><span>1</span><label>Personal</label></div>
            <div className="wizard-step active"><span>2</span><label>Address</label></div>
            <div className="wizard-step"><span>3</span><label>Education</label></div>
            <div className="wizard-step"><span>4</span><label>Experience</label></div>
            <div className="wizard-step"><span>5</span><label>KYC</label></div>
            <div className="wizard-step"><span>6</span><label>NDA</label></div>
            <div className="wizard-step"><span>7</span><label>Success</label></div>
          </div>

          <form className="wizard-card" onSubmit={n=>n.preventDefault()}>
            <div className="wizard-card-head address-card-head">
              <div>
                <h3>Step 2: Address History</h3>
                <p>Provide your current and previous addresses with dates.</p>
              </div>
              <span className="head-badge address-info-badge">
                <span className="address-info-icon">i</span>
                List all addresses from the last 7 years
              </span>
            </div>

            <div className="address-wrap">
              <div className="address-block">
                <div className="address-marker">1</div>
                <div className="address-content">
                  <div className="address-topline">
                    <span className="mini-pill solid-pill">Address 1</span>
                  </div>
                  <div className="address-grid">
                    <div className="wizard-field">
                      <label>Address Type</label>
                      <select name="addressType1" defaultValue="">
                        <option value="" disabled>Select type</option>
                        <option value="current">Current</option>
                        <option value="permanent">Permanent</option>
                      </select>
                    </div>
                    <div className="wizard-field upload-field">
                      <label>Upload Proof</label>
                      <div className="upload-drop" onClick={() => addressProof1Ref.current?.click()} style={{ cursor: 'pointer' }}>
                        <input
                          type="file"
                          ref={addressProof1Ref}
                          style={{ display: 'none' }}
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(ev) => setAddressProof1Name(ev.target.files?.[0]?.name || '')}
                        />
                        <div>
                          <strong>{addressProof1Name || 'Click to upload or drag & drop'}</strong>
                          <p>{addressProof1Name ? 'File selected' : 'PDF, JPG, PNG up to 5 MB'}</p>
                        </div>
                        <button type="button" className="mini-upload-btn">{addressProof1Name ? 'Change File' : 'Browse File'}</button>
                      </div>
                    </div>
                    <div className="wizard-field full-span">
                      <label>Full Address</label>
                      <input name="fullAddress1" defaultValue="" type="text" placeholder="Enter street address, apartment, etc." />
                    </div>
                    <div className="wizard-field">
                      <label>City</label>
                      <select name="city1" defaultValue="" disabled={!selectedState1}>
                        <option value="" disabled>{selectedState1 ? 'Select city...' : 'Select state first'}</option>
                        {cityOptions1.map((city) => (
                          <option key={city} value={city.toLowerCase().replace(/\s+/g, '-')}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="wizard-field">
                      <label>State</label>
                      <select name="state1" value={selectedState1} onChange={(event) => setSelectedState1(event.target.value)}>
                        <option value="" disabled>Select state...</option>
                        {stateOptions.map((state) => (
                          <option key={state} value={state.toLowerCase().replace(/\s+/g, '-')}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="wizard-field">
                      <label>PIN / ZIP Code</label>
                      <input name="zipCode1" defaultValue="" type="text" placeholder="Enter code" />
                    </div>
                    <div className="wizard-field">
                      <label>Date Range</label>
                      <input name="fromDate1" defaultValue="" type="text" placeholder="Start Date" />
                    </div>
                    <div className="wizard-field">
                      <label>&nbsp;</label>
                      <div className="date-inline">
                        <span className="date-arrow">to</span>
                        <input name="toDate1" defaultValue="" type="text" placeholder="End Date" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="address-block">
                <div className="address-marker secondary">2</div>
                <div className="address-content">
                  <div className="address-topline">
                    <span className="mini-pill lavender-pill">Address 2</span>
                    <button type="button" className="remove-link">Remove</button>
                  </div>
                  <div className="address-grid">
                    <div className="wizard-field">
                      <label>Address Type</label>
                      <select name="addressType2" defaultValue="">
                        <option value="" disabled>Select type</option>
                        <option value="permanent">Permanent</option>
                        <option value="current">Current</option>
                      </select>
                    </div>
                    <div className="wizard-field upload-field">
                      <label>Upload Proof</label>
                      <div className="upload-drop" onClick={() => addressProof2Ref.current?.click()} style={{ cursor: 'pointer' }}>
                        <input
                          type="file"
                          ref={addressProof2Ref}
                          style={{ display: 'none' }}
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(ev) => setAddressProof2Name(ev.target.files?.[0]?.name || '')}
                        />
                        <div>
                          <strong>{addressProof2Name || 'Click to upload or drag & drop'}</strong>
                          <p>{addressProof2Name ? 'File selected' : 'PDF, JPG, PNG up to 5 MB'}</p>
                        </div>
                        <button type="button" className="mini-upload-btn">{addressProof2Name ? 'Change File' : 'Browse File'}</button>
                      </div>
                    </div>
                    <div className="wizard-field full-span">
                      <label>Full Address</label>
                      <input name="fullAddress2" placeholder="e.g. 12, Oak Avenue, Suite 100" type="text" />
                    </div>
                    <div className="wizard-field">
                      <label>City</label>
                      <select name="city2" defaultValue="" disabled={!selectedState2}>
                        <option value="" disabled>{selectedState2 ? 'Select city...' : 'Select state first'}</option>
                        {cityOptions2.map((city) => (
                          <option key={city} value={city.toLowerCase().replace(/\s+/g, '-')}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="wizard-field">
                      <label>State</label>
                      <select name="state2" value={selectedState2} onChange={(event) => setSelectedState2(event.target.value)}>
                        <option value="" disabled>Select state...</option>
                        {stateOptions.map((state) => (
                          <option key={state} value={state.toLowerCase().replace(/\s+/g, '-')}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="wizard-field">
                      <label>PIN / ZIP Code</label>
                      <input name="zipCode2" placeholder="e.g. 73301" type="text" />
                    </div>
                    <div className="wizard-field">
                      <label>Date Range</label>
                      <input name="fromDate2" placeholder="mm/dd/yyyy" type="text" />
                    </div>
                    <div className="wizard-field">
                      <label>&nbsp;</label>
                      <div className="date-inline">
                        <span className="date-arrow">to</span>
                        <input name="toDate2" placeholder="mm/dd/yyyy" type="text" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button type="button" className="add-address-btn">Add Another Address</button>
            </div>

            <footer className="wizard-footer">
              <button type="button" className="secondary-btn compact-btn muted-btn" onClick={() => _setView('candidate-onboarding')}>Back</button>
              <span>Step 2 of 7</span>
              <div className="wizard-footer-actions">
                <button type="button" className="ghost-save" onClick={() => _persistCurrentViewForm()}>Save Changes</button>
                <button type="button" className="primary-btn compact-primary" onClick={() => { _persistCurrentViewForm(); _setView('candidate-onboarding-step3'); }}>Next Step</button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    </div>
  )
}

function _candidateOnboardingStep3() {
  return (
    <div className="candidate-page">
      <div className="candidate-shell">
        <header className="candidate-nav">
          <div className="candidate-brand">
            <div className="brand-mark candidate-brand-mark">H</div>
            <span>HRMS</span>
          </div>
          <nav className="candidate-tabs" aria-label="Candidate sections">
            <a className="active" href="/">Dashboard</a>
            <a href="/">Documents</a>
          </nav>
          <div className="candidate-user">
            <div className="avatar-badge">{userInitial}</div>
            <div>
              <strong>{displayName}</strong>
              <p>Candidate</p>
            </div>
            <button type="button" className="header-logout-btn" onClick={v}>Logout</button>
          </div>
        </header>

        <section className="onboarding-page">
          <div className="wizard-header">
            <h2>Onboarding Wizard</h2>
            <p>Please complete all steps to finalize your profile setup.</p>
          </div>

          <div className="wizard-steps">
            <div className="wizard-step done"><span>1</span><label>Personal</label></div>
            <div className="wizard-step done"><span>2</span><label>Address</label></div>
            <div className="wizard-step active"><span>3</span><label>Education</label></div>
            <div className="wizard-step"><span>4</span><label>Experience</label></div>
            <div className="wizard-step"><span>5</span><label>KYC</label></div>
            <div className="wizard-step"><span>6</span><label>NDA</label></div>
            <div className="wizard-step"><span>7</span><label>Success</label></div>
          </div>

          <form className="wizard-card" onSubmit={n=>n.preventDefault()}>
            <div className="wizard-card-head">
              <div>
                <h3>Step 3: Education Details</h3>
                <p>Add all academic qualifications and supporting documents.</p>
              </div>
              <span className="head-badge">Include all levels of education</span>
            </div>

            <div className="education-wrap">
              <div className="education-block">
                <div className="address-marker education-marker">1</div>
                <div className="education-content">
                  <div className="address-topline">
                    <div className="education-pills">
                      <span className="mini-pill solid-pill">Education 1</span>
                    </div>
                  </div>
                  <div className="education-form-card">
                    <div className="education-grid">
                      <div className="wizard-field">
                        <label>Level of Education</label>
                        <select name="educationLevel1" defaultValue="">
                          <option value="" disabled>Select level...</option>
                          <option value="undergraduate">Undergraduate</option>
                          <option value="postgraduate">Postgraduate</option>
                        </select>
                      </div>
                      <div className="wizard-field">
                        <label>Degree Name</label>
                        <input name="degreeName1" placeholder="e.g. B.Tech, MBA" type="text" />
                      </div>
                      <div className="wizard-field full-span">
                        <label>School / University</label>
                        <input name="institution1" placeholder="Enter institution name" type="text" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="education-block">
                <div className="address-marker secondary education-marker">2</div>
                <div className="education-content">
                  <div className="address-topline">
                    <div className="education-pills">
                      <span className="mini-pill solid-pill">Education 2</span>
                      <span className="mini-pill current-pill">Currently Adding</span>
                    </div>
                    <button type="button" className="remove-link">Remove</button>
                  </div>
                  <div className="education-form-card">
                    <div className="education-grid">
                      <div className="wizard-field">
                        <label>Level of Education</label>
                        <select name="educationLevel2" defaultValue="">
                          <option value="" disabled>Select level...</option>
                          <option value="intermediate">Intermediate</option>
                          <option value="undergraduate">Undergraduate</option>
                        </select>
                      </div>
                      <div className="wizard-field">
                        <label>Degree / Qualification Name</label>
                        <input name="degreeName2" placeholder="e.g. B.Sc. Computer Science, HSC" type="text" />
                      </div>
                      <div className="wizard-field full-span">
                        <label>School / University Name</label>
                        <input name="institution2" placeholder="e.g. Delhi Public School, Anna University" type="text" />
                      </div>
                      <div className="wizard-field">
                        <label>Board / University</label>
                        <select name="board2" defaultValue="">
                          <option value="" disabled>Select board/university...</option>
                          <option value="cbse">CBSE</option>
                        </select>
                      </div>
                      <div className="wizard-field">
                        <label>Year of Passing</label>
                        <select name="passingYear2" defaultValue="">
                          <option value="" disabled>Select year...</option>
                          {Array.from({ length: 17 }, (_, index) => {
                            const year = 2010 + index
                            return (
                              <option key={year} value={String(year)}>
                                {year}
                              </option>
                            )
                          })}
                        </select>
                      </div>
                      <div className="wizard-field">
                        <label>Percentage / CGPA</label>
                        <div className="inline-field-group">
                          <input name="score2" placeholder="e.g. 8.5 or 87" type="text" />
                          <select name="scoreType2" defaultValue="">
                            <option value="" disabled>Type</option>
                            <option value="cgpa">CGPA</option>
                            <option value="percentage">%</option>
                          </select>
                        </div>
                      </div>
                      <div className="wizard-field">
                        <label>Mode of Study</label>
                        <select name="studyMode2" defaultValue="">
                          <option value="" disabled>Select mode...</option>
                          <option value="full-time">Full Time</option>
                          <option value="part-time">Part-time</option>
                          <option value="distance-learning">Distance Learning</option>
                          <option value="online">Online</option>
                          <option value="hybrid">Hybrid / Blended</option>
                          <option value="regular">Regular</option>
                        </select>
                      </div>
                    <div className="wizard-field full-span">
                      <label>Upload Marksheet / Certificate (Optional)</label>
                      <div className="upload-drop" onClick={() => educationCertRef.current?.click()} style={{ cursor: 'pointer' }}>
                        <input
                          type="file"
                          ref={educationCertRef}
                          style={{ display: 'none' }}
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(ev) => setEducationCertName(ev.target.files?.[0]?.name || '')}
                        />
                        <div>
                          <strong>{educationCertName || 'Click to upload or drag & drop'}</strong>
                          <p>{educationCertName ? 'File selected' : 'PDF, JPG, PNG up to 5 MB'}</p>
                        </div>
                        <button type="button" className="mini-upload-btn">{educationCertName ? 'Change File' : 'Browse File'}</button>
                      </div>
                    </div>
                    </div>
                  </div>
                </div>
              </div>

              <button type="button" className="add-address-btn">Add Another Education</button>
            </div>

            <footer className="wizard-footer">
              <button type="button" className="secondary-btn compact-btn muted-btn" onClick={() => _setView('candidate-onboarding-step2')}>Back</button>
              <span>Step 3 of 7</span>
              <div className="wizard-footer-actions">
                <button type="button" className="ghost-save" onClick={() => _persistCurrentViewForm()}>Save Changes</button>
                <button type="button" className="primary-btn compact-primary" onClick={() => { _persistCurrentViewForm(); _setView('candidate-onboarding-step4'); }}>Next Step</button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    </div>
  )
}

function _candidateOnboardingStep4(experienceType, setExperienceType) {
  const isFresher = experienceType === 'fresher'
  const syncExperienceBlocks = (container) => {
    if (!container) return
    const blocks = [...container.querySelectorAll('[data-experience-block]')]
    blocks.forEach((block, index) => {
      const experienceNumber = index + 1
      const marker = block.querySelector('.address-marker')
      const titlePill = block.querySelector('[data-experience-title]')
      const currentPill = block.querySelector('[data-experience-current]')
      const removeButton = block.querySelector('[data-experience-remove]')
      if (marker) marker.textContent = String(experienceNumber)
      if (titlePill) titlePill.textContent = `Experience ${experienceNumber}`
      if (currentPill) currentPill.style.display = index === blocks.length - 1 ? '' : 'none'
      if (removeButton) removeButton.style.visibility = blocks.length > 1 ? 'visible' : 'hidden'
      ;[...block.querySelectorAll('input, select, textarea')].forEach((field) => {
        if (!field.name) return
        field.name = field.name.replace(/\d+$/, '') + experienceNumber
      })
    })
  }

  const addExperienceBlock = () => {
    const container = document.querySelector('[data-experience-list]')
    const template = container?.querySelector('[data-experience-block]')
    if (!container || !template) return
    const clone = template.cloneNode(true)
    ;[...clone.querySelectorAll('input, select, textarea')].forEach((field) => {
      if ('value' in field) field.value = ''
      if (field.tagName?.toLowerCase?.() === 'select') field.selectedIndex = 0
    })
    container.appendChild(clone)
    syncExperienceBlocks(container)
  }

  const removeExperienceBlock = (event) => {
    const container = document.querySelector('[data-experience-list]')
    const block = event.currentTarget.closest('[data-experience-block]')
    if (!container || !block || container.querySelectorAll('[data-experience-block]').length <= 1) return
    block.remove()
    syncExperienceBlocks(container)
  }

  return (
    <div className="candidate-page">
      <div className="candidate-shell">
        <header className="candidate-nav">
          <div className="candidate-brand">
            <div className="brand-mark candidate-brand-mark">H</div>
            <span>HRMS</span>
          </div>
          <nav className="candidate-tabs" aria-label="Candidate sections">
            <a className="active" href="/">Dashboard</a>
            <a href="/">Documents</a>
          </nav>
          <div className="candidate-user">
            <div className="avatar-badge">{userInitial}</div>
            <div>
              <strong>{displayName}</strong>
              <p>Candidate</p>
            </div>
            <button type="button" className="header-logout-btn" onClick={v}>Logout</button>
          </div>
        </header>

        <section className="onboarding-page">
          <div className="wizard-header">
            <h2>Onboarding Wizard</h2>
            <p>Please complete all steps to finalize your profile setup.</p>
          </div>

          <div className="wizard-steps">
            <div className="wizard-step done"><span>1</span><label>Personal</label></div>
            <div className="wizard-step done"><span>2</span><label>Address</label></div>
            <div className="wizard-step done"><span>3</span><label>Education</label></div>
            <div className="wizard-step active"><span>4</span><label>Experience</label></div>
            <div className="wizard-step"><span>5</span><label>KYC</label></div>
            <div className="wizard-step"><span>6</span><label>NDA</label></div>
            <div className="wizard-step"><span>7</span><label>Success</label></div>
          </div>

          <form className="wizard-card" onSubmit={n=>n.preventDefault()}>
            <div className="wizard-card-head split-head">
              <div>
                <h3>Step 4: Work Experience</h3>
                <p>Tell us about your professional background and work history.</p>
              </div>
              <span className="head-badge">List most recent experience first</span>
            </div>

            <div className="experience-wrap">
              <div className="experience-toggle">
                <button
                  type="button"
                  className={`toggle-chip ${isFresher ? 'active' : ''}`}
                  onClick={() => setExperienceType('fresher')}
                >
                  Fresher
                </button>
                <button
                  type="button"
                  className={`toggle-chip ${!isFresher ? 'active' : ''}`}
                  onClick={() => setExperienceType('experienced')}
                >
                  Experienced
                </button>
              </div>

              {isFresher ? (
                <div className="experience-banner fresher">
                  <div>
                    <strong>Fresher / New Graduate</strong>
                    <p>As a fresher, you can skip this step and proceed directly to KYC verification.</p>
                  </div>
                  <span className="head-badge subtle-badge">Selected</span>
                </div>
              ) : (
                <>
                  <div className="experience-banner">
                    <div>
                      <strong>Experienced Professional</strong>
                      <p>Please add all relevant work experiences. Start with your most recent position.</p>
                    </div>
                    <span className="head-badge subtle-badge">Selected</span>
                  </div>

                  <div data-experience-list>
                    <div className="education-block" data-experience-block>
                      <div className="address-marker education-marker">1</div>
                      <div className="education-content">
                        <div className="address-topline">
                          <div className="education-pills">
                            <span className="mini-pill solid-pill" data-experience-title>Experience 1</span>
                            <span className="mini-pill current-pill" data-experience-current>Currently Adding</span>
                          </div>
                          <button
                            type="button"
                            className="remove-link"
                            data-experience-remove
                            onClick={removeExperienceBlock}
                            style={{ visibility: 'hidden' }}
                          >
                            Remove
                          </button>
                        </div>

                        <div className="education-form-card">
                          <div className="experience-grid">
                            <div className="wizard-field">
                              <label>Company Name</label>
                              <input name="companyName1" placeholder="e.g. Tata Consultancy Services" type="text" />
                            </div>
                            <div className="wizard-field">
                              <label>Job Title</label>
                              <input name="jobTitle1" placeholder="e.g. Software Engineer, Product Manager" type="text" />
                            </div>
                            <div className="wizard-field">
                              <label>Employment Type</label>
                              <select name="employmentType1" defaultValue="">
                                <option value="" disabled>Select type...</option>
                                <option value="full-time">Full Time</option>
                                <option value="part-time">Part Time</option>
                                <option value="contract">Contract</option>
                                <option value="internship">Internship</option>
                              </select>
                            </div>
                            <div className="wizard-field">
                              <label>Location</label>
                              <input name="workLocation1" placeholder="e.g. Mumbai, India" type="text" />
                            </div>
                            <div className="wizard-field">
                              <label>Start Date</label>
                              <input name="experienceStartDate1" placeholder="mm/dd/yyyy" type="text" />
                            </div>
                            <div className="wizard-field">
                              <label>End Date</label>
                              <input name="experienceEndDate1" placeholder="mm/dd/yyyy" type="text" />
                            </div>
                            <div className="wizard-field full-span">
                              <label>Key Responsibilities</label>
                              <textarea
                                name="responsibilities1"
                                className="wizard-textarea"
                                placeholder="Describe your role, achievements, and responsibilities..."
                                rows="5"
                              />
                            </div>
                            <div className="wizard-field full-span">
                              <label>Skills / Technologies Used (Optional)</label>
                              <div className="skills-box">
                                <input
                                  name="skills1"
                                  className="skill-input"
                                  placeholder="Add skill..."
                                  type="text"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button type="button" className="add-address-btn" onClick={addExperienceBlock}>Add Experience</button>
                </>
              )}
            </div>

            <footer className="wizard-footer">
              <button type="button" className="secondary-btn compact-btn muted-btn" onClick={() => _setView('candidate-onboarding-step3')}>Back</button>
              <span>Step 4 of 7</span>
              <div className="wizard-footer-actions">
                <button type="button" className="ghost-save" onClick={() => _persistCurrentViewForm()}>Save Changes</button>
                <button type="button" className="primary-btn compact-primary" onClick={() => { _persistCurrentViewForm(); _setView('candidate-onboarding-step5'); }}>Next</button>
                <button type="button" className="ghost-save" onClick={() => _persistCurrentViewForm()}>Save Changes</button>
                <button type="button" className="primary-btn compact-primary" onClick={() => { _persistCurrentViewForm(); _setView('candidate-onboarding-step6'); }}>Next</button>
                <button type="button" className="ghost-save" onClick={() => _persistCurrentViewForm()}>Save Changes</button>
                <button type="button" className="primary-btn compact-primary" onClick={() => { _persistCurrentViewForm(); _setView('candidate-onboarding-success'); }}>Next</button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    </div>
  )
}

function _adminNavIcon(icon) {
  if (icon === 'chart') return <path d="M4 13h3v5H4v-5Zm6-6h3v11h-3V7Zm6 3h3v8h-3v-8Z" />
  if (icon === 'doc') return <path d="M6 3h8l4 4v14H6V3Zm8 1v4h4" />
  if (icon === 'check') return <path d="m5 12 4 4L19 6" />
  if (icon === 'bars') return <path d="M5 7h14M5 12h14M5 17h10" />
  if (icon === 'card') return <path d="M4 7h16v10H4V7Zm0 3h16" />
  if (icon === 'stamp') return <path d="M8 14h8l1 5H7l1-5Zm4-9a3 3 0 0 1 3 3c0 1.5-1 2.4-2 3.2V14h-2v-2.8C10 10.4 9 9.5 9 8a3 3 0 0 1 3-3Z" />
  if (icon === 'shield') return <path d="M12 3 19 6v5c0 4.2-2.8 7.8-7 10-4.2-2.2-7-5.8-7-10V6l7-3Z" />
  return <path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0-5v3m0 12v3M3 12h3m12 0h3m-3.8-7.2-2.1 2.1M8.9 17.1l-2.1 2.1m0-14.4 2.1 2.1m6.2 10.2 2.1 2.1" />
}

function _payrollAdminSidebar(activeView) {
  const navSections = uiData.payrollAdmin.sidebarSections

  return (
    <aside className="payroll-admin-sidebar">
      <div className="payroll-admin-brand"><div className="payroll-admin-brand-mark">HR</div><strong>HRMS</strong></div>
      <nav className="payroll-admin-nav" aria-label="Payroll admin sections">
        {navSections.map(([section, items]) => (
          <div className="payroll-admin-nav-section" key={section}>
            <span>{section}</span>
            {items.map(([label, icon, view]) => (
              <button type="button" className={'payroll-admin-nav-item ' + (activeView === view ? 'active' : '')} onClick={() => _setView(view)} key={label}>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{_adminNavIcon(icon)}</svg>
                {label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="payroll-admin-logout">
        <button type="button" className="logout-btn" onClick={() => _setView('employee-payroll-portal')}>
          Exit
        </button>
      </div>
    </aside>
  )
}

function _payrollAdminTopbar(title, subtitle) {
  return (
    <div className="payroll-admin-topbar">
      <div><h1>{title}</h1><p>{subtitle}</p></div>
      <div className="payroll-admin-actions">
        <button type="button" className="payroll-admin-date">May 2025</button>
        <button type="button" className="icon-chip">!</button>
        <div className="payroll-admin-user"><div><strong>Auditor</strong><span>Payroll Auditor</span></div><button type="button" className="icon-chip admin-chip active" aria-label="Payroll admin"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="2.2" /><circle cx="16" cy="8" r="3" stroke="currentColor" strokeWidth="2.2" /><path d="M3.5 18.5c.45-3.15 2.25-5 4.5-5s4.05 1.85 4.5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M11.5 14.2c.85-.48 1.78-.72 2.8-.72 2.55 0 4.4 1.82 4.9 5.02" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button></div>
        <button type="button" className="topbar-logout-btn" onClick={() => _setView('employee-payroll-portal')}><span>Logout</span></button>
      </div>
    </div>
  )
}

function _payrollAdminDashboard() {
  const { steps, alerts, runs, metricIcons, metrics } = uiData.payrollAdmin.dashboard

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('Payroll Dashboard', 'Overview of payroll operations and key metrics')}
      <section className="payroll-admin-metrics">{metrics.map(({ label, value, note }, index) => <div className="payroll-admin-card metric" key={label}><div className={'payroll-admin-metric-icon ' + metricIcons[index]}>{index === 0 ? 'U' : index === 1 ? 'C' : 'F'}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</section>
      <section className="payroll-admin-layout"><div className="payroll-admin-card payroll-cycle-card"><h2>Payroll Cycle Status</h2><div className="payroll-cycle-track">{steps.map(([label, status, state], index) => <div className={'payroll-cycle-step ' + state} key={label}><span>{state === 'done' ? '?' : index + 1}</span><strong>{label}</strong><small>{status}</small></div>)}</div><div className="payroll-admin-note"><span>i</span><p>Payroll is ready for approval. Please review flagged items.</p><button type="button" onClick={() => setShowPayrollDetails(true)}>View Payroll Details</button></div></div><aside className="payroll-admin-card alerts-card"><div className="admin-card-head"><h2>Alerts & Notifications</h2><button type="button">View All</button></div>{alerts.map(([title, detail, count, tone]) => <div className={'admin-alert ' + tone} key={title}><span className="alert-dot" /><div><strong>{title}</strong><small>{detail}</small></div><em>{count}</em></div>)}</aside></section>
      <section className="payroll-admin-bottom"><div className="payroll-admin-card recent-runs-card"><h2>Recent Payroll Runs</h2><table><thead><tr><th>Payroll Cycle</th><th>Total Employees</th><th>Status</th><th>Completed On</th><th>Action</th></tr></thead><tbody>{runs.map(([cycle, employees, status, completed, action]) => <tr key={cycle}><td>{cycle}</td><td>{employees}</td><td><span className={'status-pill ' + (status === 'Completed' ? 'complete' : '')}>{status}</span></td><td>{completed}</td><td>{action}</td></tr>)}</tbody></table></div><div className="payroll-admin-card admin-quick-card"><h2>Quick Actions</h2><div className="admin-quick-actions"><button type="button" onClick={() => setShowPayrollDetails(true)}><span>doc</span><strong>View Payroll Details</strong></button><button type="button"><span>ok</span><strong>Pending Approvals</strong></button></div></div></section>
      {showPayrollDetails ? <div className="payroll-details-overlay"><div className="payroll-details-modal"><header className="payroll-details-head"><div><h2>Payroll Overview - May 2025</h2><p>Complete summary of payroll run for May 1 - May 31, 2025</p></div><button type="button" onClick={() => setShowPayrollDetails(false)}>x</button></header><section className="payroll-details-cycle"><div><span>Payroll Cycle</span><strong>May 2025</strong></div><div><span>Pay Period</span><strong>May 1 - May 31, 2025</strong></div><div><span>Total Employees</span><strong>120</strong></div><div><span>Status</span><em>In Progress</em></div><div><span>Processed On</span><strong>-</strong></div><div><span>Created By</span><strong>HR Team</strong></div></section><section className="payroll-details-metrics">{[['Total Gross Pay','Rs.1,24,80,000','+4.35%'],['Total Deductions','Rs.18,75,200','-3.21%'],['Net Pay','Rs.1,06,04,800','+4.75%'],['Taxes & Contributions','Rs.15,20,000','+2.18%'],['Bonuses / Adjustments','Rs.4,35,000','+6.12%']].map(([label,value,delta]) => <div key={label}><span>{label}</span><strong>{value}</strong><small>{delta}</small></div>)}</section><div className="payroll-details-grid"><section className="payroll-details-card payroll-summary-report"><div className="payroll-details-card-head"><h3>Payroll Summary Report</h3><button type="button">...</button></div><table><thead><tr><th>Particulars</th><th>Current (May '25)</th><th>Previous (Apr '25)</th><th>Variance</th><th>% Change</th></tr></thead><tbody>{[['Total Employees','120','115','+5','+4.3%'],['Total Gross Pay','Rs.1,24,80,000','Rs.1,19,60,000','+Rs.5,20,000','+4.35%'],['Total Deductions','Rs.18,75,200','Rs.19,37,400','-Rs.62,200','-3.21%'],['Net Pay','Rs.1,06,04,800','Rs.1,00,22,600','+Rs.5,82,200','+4.75%'],['Employer Contrib. (PF+ESI)','Rs.14,97,600','Rs.14,35,200','+Rs.62,400','+4.34%']].map(row => <tr key={row[0]}>{row.map((cell,index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table></section><aside className="payroll-details-side"><section className="payroll-details-card exception-card"><div className="payroll-details-card-head"><h3>Summary of Exceptions</h3><span>6</span></div>{[['Mismatched salary','2','red'],['Missing bank details','3','amber'],['Timesheet not submitted','5','yellow'],['Reimbursement over policy','1','blue']].map(([label,count,tone]) => <div className={'exception-row ' + tone} key={label}><span></span><strong>{label}</strong><em>{count}</em></div>)}<button type="button">Review Exceptions</button></section><section className="payroll-details-card info-card"><h3>Report Information</h3><p>Payroll data includes salary, deductions, taxes and employer contributions for the selected month.</p></section></aside></div><footer><button type="button">Download Report</button><div><button type="button" onClick={() => setShowPayrollDetails(false)}>Close</button><button type="button" className="primary">View Detailed Report</button></div></footer></div></div> : null}
    </main></div></div>
  )
}

function _payrollAdminOverview() {
  const metrics = uiData.payrollAdmin.overview.metrics
  const employees = uiData.payrollAdmin.overview.employees

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-overview')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('Payroll Overview', 'Review payroll summary and employee-level breakdown')}
      <section className="payroll-overview-metrics">{metrics.map(([label, value, badge, note, tone]) => <div className="payroll-admin-card overview-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'flag' ? 'F' : tone === 'clock' ? 'C' : tone === 'success' ? '?' : 'U'}</div><span>{label}</span><strong>{value}</strong><small>{badge}</small><p>{note}</p></div>)}</section>
      <section className="payroll-admin-card flagged-employees-card"><div className="flagged-head"><div><strong>Flagged Employees</strong><p>Requires auditor review before approval</p></div><span>6 Flagged</span></div>{employees.map(([name, meta, tag, issue]) => <div className="flagged-row" key={name}><div className="flagged-person"><div className="flagged-avatar">{name.split(' ').map(part => part[0]).join('')}</div><div><strong>{name}</strong><small>{meta}</small></div></div><span className={'flag-tag ' + (tag === 'Missing Bank' ? 'amber' : 'red')}>{tag}</span><p>{issue}</p><button type="button" onClick={() => setShowEmployeePayrollDetails(true)}>View Details</button></div>)}</section>
      <div className="payroll-overview-note"><span>i</span><p>Payroll data is auto-calculated. Review flagged items before approval.</p><small>Data as of May 25, 2025 - 10:30 AM</small></div>
      {showEmployeePayrollDetails ? <div className="employee-payroll-modal-overlay"><div className="employee-payroll-modal"><header className="employee-payroll-modal-head"><div><h2>Employee Payroll Details</h2><p>Detailed payroll and approval information</p></div><div className="employee-payroll-head-actions"><button type="button" className="download-payslip-btn"><span>?</span>Download Payslip</button><button type="button" className="close" onClick={() => setShowEmployeePayrollDetails(false)}>x</button></div></header><section className="employee-payroll-profile"><div className="flagged-avatar photo">RS</div><div><strong>Rahul Sharma</strong><small>Engineering Department</small><small>Joined Jan 15, 2022</small></div><dl><div><dt>EMP ID</dt><dd>EMP-3042</dd></div><div><dt>Payroll Cycle</dt><dd>May 2025</dd></div><div><dt>Pay Period</dt><dd>May 1-31, 2025</dd></div><div><dt>Employment</dt><dd>Full Time</dd></div><div><dt>Location</dt><dd>Bangalore</dd></div><div><dt>Bank Account</dt><dd>****4567</dd></div></dl><aside><span>Processed</span><span className="warn">Pending Approval</span><span className="bad">Salary Spike</span></aside></section><section className="employee-payroll-money-grid"><div className="employee-payroll-card"><h3>Earnings</h3>{[['Basic Salary','Rs.60,000'],['HRA','Rs.24,000'],['Special Allowance','Rs.15,000'],['Conveyance','Rs.2,000'],['Medical Allowance','Rs.1,500'],['Bonus','Rs.5,000']].map(([label,value]) => <p key={label}><span>{label}</span><strong>{value}</strong></p>)}<footer><strong>Total Earnings</strong><em>Rs.1,07,500</em></footer></div><div className="employee-payroll-card"><h3>Deductions</h3>{[['Provident Fund (PF)','Rs.7,200'],['Professional Tax','Rs.200'],['TDS','Rs.6,000'],['ESI','Rs.750'],['Loan Recovery','Rs.4,000'],['Other Deductions','Rs.2,850']].map(([label,value]) => <p key={label}><span>{label}</span><strong>{value}</strong></p>)}<footer className="red"><strong>Total Deductions</strong><em>Rs.21,000</em></footer></div><div className="employee-payroll-card summary"><h3>Summary</h3>{[['Total Earnings','Rs.1,07,500'],['Total Deductions','Rs.21,000'],['Payable Days','22 / 31'],['Per Day Salary','Rs.3,935']].map(([label,value]) => <p key={label}><span>{label}</span><strong>{value}</strong></p>)}<div className="net-pay-box"><span>Net Pay</span><strong>Rs.86,500</strong><small>Eighty-Six Thousand Five Hundred Rupees Only</small></div></div></section><section className="employee-payroll-lower-grid"><div className="employee-payroll-card flags"><h3>Payroll Flags <span>2 Issues</span></h3><div className="flag-alert red"><strong>Salary Spike Detected</strong><small>Salary increased by +40% compared to last month. Requires manual review.</small></div><div className="flag-alert amber"><strong>Bonus Added</strong><small>Rs.5,000 one-time performance bonus added to May payroll.</small></div></div><div className="employee-payroll-card workflow"><h3>Approval Workflow</h3><div><span className="done">OK</span><strong>Payroll Processed</strong><small>System auto-run completed</small><em>Completed</em></div><div><span className="pending">!</span><strong>Pending Auditor Review</strong><small>Awaiting Alex Morgan's review</small><em>In Progress</em></div></div><div className="employee-payroll-card history"><h3>Payroll History</h3><table><thead><tr><th>Month</th><th>Net Pay</th><th>Change</th><th>Status</th></tr></thead><tbody>{[['May 2025','Rs.86,500','+40%','Pending'],['Apr 2025','Rs.61,800','+2.1%','Approved'],['Mar 2025','Rs.60,500','+1.4%','Approved']].map(row => <tr key={row[0]}>{row.map(cell => <td key={cell}>{cell}</td>)}</tr>)}</tbody></table></div></section><footer className="employee-payroll-modal-foot"><button type="button" onClick={() => setShowEmployeePayrollDetails(false)}>Close</button><p>Salary spike requires verification before approval</p><div><button type="button" className="reject">Reject</button><button type="button" className="approve">Approve</button></div></footer></div></div> : null}
    </main></div></div>
  )
}

function _payrollAdminProcessing() {
  const metrics = uiData.payrollAdmin.processing.metrics
  const employees = uiData.payrollAdmin.processing.employees
  const actions = uiData.payrollAdmin.processing.actions

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-processing')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('Payroll Processing', 'Manage and finalize April 2025 payroll run')}
      <section className="payroll-overview-metrics processing-metrics">{metrics.map(([label, value, badge, note, tone]) => <div className="payroll-admin-card overview-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'flag' ? '!' : tone === 'clock' ? 'D' : tone === 'success' ? '?' : '?'}</div><span>{label}</span><strong>{value}</strong><small className={badge.startsWith('-') ? 'warning' : ''}>{badge}</small><p>{note}</p></div>)}</section>
      <section className="processing-layout">
        <div className="payroll-admin-card employee-register-card">
          <div className="register-head"><div><h2>Employee Payroll Register</h2><p>April 2025 ? 256 employees</p></div></div>
          <div className="register-tools"><label><span>?</span><input type="text" placeholder="Search employees..." /></label><button type="button">Department</button><button type="button">Status: All</button><button type="button">Export</button></div>
          <table><thead><tr><th>Employee</th><th>Dept.</th><th>Gross</th><th>TDS</th><th>PF</th><th>Net Pay</th><th>Status</th><th>Action</th></tr></thead><tbody>{employees.map(([name, dept, gross, tds, pf, net, status, action]) => <tr key={name}><td><div className="register-person"><div className="flagged-avatar">{name.split(' ').map(p=>p[0]).join('')}</div><strong>{name}</strong></div></td><td>{dept}</td><td>{gross}</td><td>{tds}</td><td>{pf}</td><td>{net}</td><td><span className={'process-status ' + status.toLowerCase().replace(' ', '-')}>{status}</span></td><td><button type="button" className="register-action-btn">{action}</button></td></tr>)}</tbody></table>
          <div className="register-foot"><span>Showing 1 to 4 of 256 employees</span><div><button type="button">?</button><button type="button" className="active">1</button><button type="button">2</button><button type="button">3</button><button type="button">...</button><button type="button">64</button><button type="button">?</button></div></div>
        </div>
        <aside className="processing-side">
          <div className="payroll-admin-card pay-breakdown-card"><h2>Pay Breakdown</h2><p>April 2025</p><div className="breakdown-list"><span>Earnings</span><div><p>Basic</p><strong>?95 L</strong></div><div><p>HRA</p><strong>?55 L</strong></div><div><p>Allowances</p><strong>?30 L</strong></div><div><p>Bonus</p><strong>?20 L</strong></div><div><p>Overtime</p><strong>?5 L</strong></div><div className="total"><p>Total Earnings</p><strong>?2.05 Cr</strong></div><span>Deductions</span><div><p>TDS</p><strong>?25 L</strong></div><div><p>PF</p><strong>?15 L</strong></div><div><p>ESI</p><strong>?2 L</strong></div><div className="total danger"><p>Total Deductions</p><strong>?42 L</strong></div></div><div className="net-disbursal"><span>Net Disbursal</span><strong>?1.98 Cr</strong><small>April 2025</small></div></div>
          <div className="payroll-admin-card pending-actions-card"><div className="admin-card-head"><h2>Pending Actions</h2><em>6</em></div><p>Requires your attention</p>{actions.map(([title, detail, count, tone]) => <div className={'pending-action ' + tone} key={title}><span>{tone === 'red' ? '!' : tone === 'amber' ? 'T' : 'A'}</span><div><strong>{title}</strong><small>{detail}</small></div><em>{count}</em></div>)}<button type="button" className="view-all-actions">View all actions ?</button></div>
        </aside>
      </section>
    </main></div></div>
  )
}

function _payrollAdminReports() {
  const metrics = uiData.payrollAdmin.reports.metrics
  const reports = uiData.payrollAdmin.reports.reports
  const compliance = uiData.payrollAdmin.reports.compliance

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-reports')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('Payroll Reports', 'Download payroll, tax, and statutory reports')}
      <section className="payroll-overview-metrics reports-metrics">{metrics.map(([label, value, badge, note, tone]) => <div className="payroll-admin-card overview-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'success' ? '?' : tone === 'clock' ? 'C' : 'R'}</div><span>{label}</span><strong>{value}</strong><small>{badge}</small><p>{note}</p></div>)}</section>
      <section className="payroll-admin-card reports-list-card"><div className="reports-list-head"><div><h2>Payroll Reports</h2><p>Read-only ? May 2025</p></div><span>Read Only</span></div><div className="reports-tools"><label><span>?</span><input type="text" placeholder="Search report name" /></label><button type="button">Filter by Type: All</button><button type="button">Filter by Month: May 2025</button><button type="button">?</button></div><table><thead><tr><th>Report Name</th><th>Type</th><th>Generated On</th><th>Status</th><th>Action</th></tr></thead><tbody>{reports.map(([name, desc, type, generated]) => <tr key={name}><td><div className="report-name"><span>{type[0]}</span><div><strong>{name}</strong><small>{desc}</small></div></div></td><td><em className={'report-type ' + type.toLowerCase()}>{type}</em></td><td>{generated}</td><td><span className="status-pill complete">Ready</span></td><td><button type="button" className="download-report-btn">Download</button></td></tr>)}</tbody></table><div className="register-foot"><span>Showing 5 of 18 reports</span><div><button type="button">&lt;</button><button type="button" className="active">1</button><button type="button">2</button><button type="button">3</button><button type="button">&gt;</button></div></div></section>
      <section className="payroll-admin-card compliance-reports-card"><div className="reports-list-head"><div><h2>Statutory & Compliance Reports</h2><p>PF, ESI and TDS compliance overview for May 2025</p></div><span className="compliant-pill">All Compliant</span></div><div className="compliance-report-grid">{compliance.map(([title, subtitle, row1, value1, row2, value2]) => <div className="compliance-report-tile" key={title}><div className="compliance-title"><span>{title[0]}</span><div><strong>{title}</strong><small>{subtitle}</small></div><em>Compliant</em></div><div className="compliance-row"><p>{row1}</p><strong>{value1}</strong></div><div className="compliance-row"><p>{row2}</p><strong>{value2}</strong></div><button type="button">Download {title}</button></div>)}</div></section>
      <div className="payroll-overview-note"><span>i</span><p>All reports are generated from finalized payroll data and audit logs.</p><small>Last synced May 25, 2025 ? 10:30 AM</small></div>
    </main></div></div>
  )
}

function _payrollAdminReimbursements() {
  const metrics = uiData.payrollAdmin.reimbursements.metrics
  const claimTypes = uiData.payrollAdmin.reimbursements.claimTypes
  const activities = uiData.payrollAdmin.reimbursements.activities

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-reimbursements')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('Reimbursements Dashboard', 'Overview of expense reimbursements and activities')}
      <section className="reimbursement-metrics">{metrics.map(([label, value, note, tone]) => <div className="payroll-admin-card reimbursement-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'rupee' ? '?' : tone === 'success' ? '?' : tone === 'flag' ? '!' : tone === 'clock' ? 'C' : 'R'}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</section>
      <section className="reimbursement-layout">
        <div className="payroll-admin-card reimbursement-overview-card"><div className="reports-list-head"><div><h2>Reimbursements Overview</h2><p>Claims breakdown for May 2025</p></div></div><div className="reimbursement-overview-body"><div className="donut-section"><span>Claims by Status</span><div className="claims-donut"><strong>42</strong><small>Total</small></div><div className="donut-legend"><p><i className="green"></i>Approved</p><p><i className="amber"></i>Pending</p><p><i className="red"></i>Rejected</p><p><i className="gray"></i>On Hold</p></div></div><div className="claims-type-section"><span>Claims by Type</span>{claimTypes.map(([label, count, tone]) => <div className="claim-type-row" key={label}><div><strong>{label}</strong><em>{count}</em></div><span className={tone} style={{ width: String(count * 6) + '%' }} /></div>)}</div></div></div>
        <aside className="payroll-admin-card reimbursement-activity-card"><div className="reports-list-head"><div><h2>Recent Activities</h2><p>Latest claim events</p></div></div>{activities.map(([title, detail, tone]) => <div className={'reimbursement-activity ' + tone} key={title}><span>{tone === 'green' ? '?' : tone === 'red' ? '!' : tone === 'amber' ? 'C' : 'i'}</span><div><strong>{title}</strong><small>{detail}</small></div></div>)}<button type="button" className="view-all-actions">View all activities ?</button></aside>
      </section>
      <div className="payroll-overview-note"><span>i</span><p>All approved reimbursements are automatically added to payroll and will be processed in the next cycle.</p><small>Data as of May 2025</small></div>
    </main></div></div>
  )
}

function _payrollAdminApprovals() {
  const metrics = uiData.payrollAdmin.approvals.metrics
  const claims = uiData.payrollAdmin.approvals.claims

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-approvals')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('Reimbursements Approvals', 'Review and approve employee expense claims')}
      <section className="approval-metrics">{metrics.map(([label, value, badge, tone]) => <div className="payroll-admin-card reimbursement-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'success' ? 'OK' : tone === 'flag' ? '!' : tone === 'clock' ? 'C' : 'H'}</div><span>{label}</span><strong>{value}</strong><small>{badge}</small></div>)}</section>
      <section className="approvals-layout">
        <div className="payroll-admin-card approvals-table-card"><div className="claims-head"><div><h2>Claims Pending Approval</h2><p>12 claims awaiting your decision</p></div><span>12 Pending</span></div><div className="reports-tools approvals-tools"><label><span>S</span><input type="text" placeholder="Search by employee or claim ID" /></label><button type="button">Type: All</button><button type="button">Status: Pending</button><button type="button">Amount: All</button><button type="button">Clear Filters</button></div><table><thead><tr><th></th><th>Claim ID</th><th>Employee</th><th>Type</th><th>Amount</th><th>Submitted On</th><th>Status</th><th>Flags</th><th>Action</th></tr></thead><tbody>{claims.map(([id, name, type, amount, date, status, flag]) => <tr key={id}><td><input type="checkbox" /></td><td><a>{id}</a></td><td><div className="register-person"><div className="flagged-avatar">{name.split(' ').map(p=>p[0]).join('')}</div><strong>{name}</strong></div></td><td><span className={'claim-type-pill ' + type.toLowerCase()}>{type}</span></td><td>{amount}</td><td>{date}</td><td><span className="process-status under-review">{status}</span></td><td><span className={'approval-flag ' + (flag === 'None' ? 'none' : flag === 'Duplicate' ? 'red' : 'amber')}>{flag}</span></td><td><div className="approval-row-actions"><button type="button" onClick={() => setShowClaimReview(true)}>View</button><button type="button" className="approve">Approve</button><button type="button" className="reject">Reject</button></div></td></tr>)}</tbody></table><div className="register-foot"><span>Showing 5 of 12 pending claims</span><div><button type="button">&lt;</button><button type="button" className="active">1</button><button type="button">2</button><button type="button">3</button><button type="button">&gt;</button></div></div></div>
        <aside className="payroll-admin-card approval-action-card"><div className="approval-action-head"><span>A</span><div><strong>Approval Action</strong><small>CLM-2025-0042 - Rahul Sharma</small></div></div><div className="approval-detail-row"><span>Claim Amount</span><strong>Rs.3,200</strong><em>Travel</em></div><div className="decision-box"><strong>Decision *</strong><label className="selected"><input type="radio" defaultChecked />Approve</label><label><input type="radio" />Reject</label><label><input type="radio" />Hold</label></div><label className="comments-box"><span>Comments *</span><textarea defaultValue="Claim is valid and within policy. Approved." /><small>Comments will be visible to the employee.</small></label><div className="policy-box"><strong>Policy Compliant</strong><small>Within Rs.5,000 travel limit</small></div><div className="approval-action-buttons"><button type="button">Cancel</button><button type="button" className="primary">Approve Claim</button></div></aside>
      </section>
      <div className="payroll-overview-note"><span>i</span><p>Note: Approved reimbursements are automatically added to payroll and will be processed in the next cycle.</p><small>Data as of May 2025</small></div>
      {showClaimReview ? <div className="claim-review-overlay"><div className="claim-review-modal"><header className="claim-review-head"><div><h2>Review Expense Claim</h2><p>Review claim details, documents and take action</p></div><span>CLM-2025-0042</span><button type="button" onClick={() => setShowClaimReview(false)}>x</button></header><section className="claim-review-summary"><div className="flagged-avatar">RS</div><div><strong>Rahul Sharma</strong><small>Engineering - Software Engineer</small></div><dl><div><dt>Claim ID</dt><dd>CLM-2025-0042</dd></div><div><dt>Type</dt><dd>Travel</dd></div><div><dt>Date</dt><dd>Apr 20, 2025</dd></div><div><dt>Amount</dt><dd>Rs.3,200</dd></div><div><dt>Purpose</dt><dd>Client Meeting</dd></div></dl><aside><span>Submitted</span><span>Pending Approval</span><strong>Rs.3,200</strong></aside></section><nav className="claim-review-tabs"><button type="button">Claim Details</button><button type="button" className="active">Documents</button><button type="button">Approval History</button><button type="button">Notes & Comments</button></nav><div className="claim-review-body"><main><div className="claim-doc-head"><strong>Claim Documents</strong><span>4 files</span><button type="button">Download All</button></div><table className="claim-doc-table"><thead><tr><th>Document Name</th><th>Type</th><th>Uploaded On</th><th>By</th><th>Size</th><th>Action</th></tr></thead><tbody>{[['Flight Ticket','PDF','245 KB'],['Hotel Invoice','PDF','182 KB'],['Taxi Receipt','JPG','98 KB'],['Client Meeting Agenda','DOCX','54 KB']].map(([name,type,size]) => <tr key={name}><td>{name}</td><td><span>{type}</span></td><td>Apr 20, 2025</td><td>R. Sharma</td><td>{size}</td><td><button type="button">View</button></td></tr>)}</tbody></table><div className="document-viewer"><div className="viewer-toolbar"><strong>Document Viewer</strong><span>Secure Preview</span><em>Flight Ticket.pdf</em><button type="button">100%</button><button type="button">1 / 1</button></div><div className="ticket-preview"><div><span>IndiGo</span><strong>BLR</strong><small>Bengaluru<br/>06:20</small></div><div><span>1H 55M</span><strong>--</strong><small>Non-stop</small></div><div><span>Economy</span><strong>BOM</strong><small>Mumbai<br/>08:15</small></div><div><span>Seat</span><strong>14C</strong><small>Window</small></div></div></div></main><aside><div className="claim-modal-card"><h3>Claim Summary</h3><div><span>Requested</span><strong>Rs.3,200</strong></div><div><span>Approved</span><strong>Rs.0</strong></div><div><span>Rejected</span><strong>Rs.0</strong></div><div><span>Balance</span><strong>Rs.3,200</strong></div><p>4 documents uploaded</p><em>All documents submitted. Awaiting auditor review.</em></div><div className="claim-modal-card"><h3>Take Action</h3><label>Reviewer Comment<textarea placeholder="Add your review comments here..." /></label><label>Approve Amount (Rs.)<input defaultValue="3,200" /></label><button type="button" className="approve-modal-btn">Approve Claim</button><button type="button" className="reject-modal-btn">Reject Claim</button><small>All actions are logged and auditable</small></div></aside></div><footer><button type="button" onClick={() => setShowClaimReview(false)}>Close</button></footer></div></div> : null}
    </main></div></div>
  )
}

function _payrollAdminPfEsi() {
  const metrics = [['Total Employees', '256', 'Active Employees', 'users'], ['PF Enrolled', '240', '93.75% of Total', 'success'], ['ESI Enrolled', '186', '72.66% of Total', 'purple'], ['PF Payable (May 2025)', '?18,74,320', 'Employer + Employee', 'success'], ['ESI Payable (May 2025)', '?6,84,960', 'Employer Contribution', 'purple']]
  const quickActions = ['Upload PF Return (ECR)', 'Upload ESI Return', 'Download PF Payment Challan', 'Download ESI Payment Challan', 'Payment History', 'View Compliance Calendar']
  const dates = [['PF Payment Due', 'May 15, 2025', 'PF'], ['ESI Payment Due', 'May 21, 2025', 'ESI'], ['PF Return Due', 'May 25, 2025', 'PF'], ['ESI Return Due', 'May 31, 2025', 'ESI']]

  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-pf-esi')}<main className="payroll-admin-main">
      {_payrollAdminTopbar('PF / ESI Overview', 'Manage Provident Fund and Employee State Insurance')}
      <section className="pfesi-metrics">{metrics.map(([label, value, note, tone]) => <div className="payroll-admin-card reimbursement-metric pfesi-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'purple' ? 'E' : tone === 'success' ? '?' : 'U'}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</section>
      <section className="pfesi-layout">
        <div className="pfesi-main-column">
          <div className="payroll-admin-card contribution-card"><div className="reports-list-head"><div><h2>Contribution Overview (May 2025)</h2><p>Statutory contribution breakdown for the current month</p></div></div><div className="contribution-tabs"><button type="button" className="active">Provident Fund (PF)</button><button type="button" onClick={() => _setView('employee-payroll-admin-esi')}>Employee State Insurance (ESI)</button></div><div className="pf-total-box"><span>Total PF Payable</span><strong>?18,74,320</strong><em>12% Rate</em></div><div className="pf-contribution-grid"><div><span>Employer Contribution</span><strong>?9,37,160</strong><small>50% of total payable</small></div><div><span>Employee Contribution</span><strong>?9,37,160</strong><small>50% of total payable</small></div></div><div className="pfesi-info-line"><span>i</span><p>PF contributions are calculated at 12% of Basic + DA as per EPF Act, 1952.</p></div></div>
          <div className="payroll-admin-card enrollment-card"><h2>Enrollment Summary</h2><p>PF & ESI enrollment overview ? 256 Total Employees</p><div className="enrollment-grid"><div><span>PF Enrolled</span><strong>240</strong><small>93.75%</small></div><div><span>Not PF</span><strong>16</strong><small>6.25%</small></div><div><span>ESI Enrolled</span><strong>186</strong><small>72.66%</small></div><div><span>Not ESI</span><strong>70</strong><small>27.34%</small></div></div></div>
          <div className="payroll-admin-card contribution-breakup-card"><h2>Contribution Breakup (May 2025)</h2><p>Total statutory liability breakdown</p><div className="liability-total"><span>Total Liability</span><strong>?25,59,280</strong><small>PF + ESI Combined</small></div><div className="liability-row"><span>PF</span><div><i style={{ width: '73%' }}></i></div><strong>?18,74,320 <small>73.2%</small></strong></div><div className="liability-row purple"><span>ESI</span><div><i style={{ width: '27%' }}></i></div><strong>?6,84,960 <small>26.8%</small></strong></div></div>
        </div>
        <aside className="pfesi-side-column"><div className="payroll-admin-card compliance-status-card"><h2>Compliance Status</h2><p>Statutory filing status for May 2025</p><div className="compliance-status good"><span>?</span><div><strong>PF Compliance</strong><small>Up to date ? May 2025</small></div><em>Compliant</em></div><div className="compliance-status good"><span>?</span><div><strong>ESI Compliance</strong><small>Up to date ? May 2025</small></div><em>Compliant</em></div></div><div className="payroll-admin-card quick-actions-card"><h2>Quick Actions</h2>{quickActions.map((action, index) => <button type="button" key={action}><span>{index < 4 ? '?' : index === 4 ? '?' : '?'}</span>{action}<em>?</em></button>)}</div><div className="payroll-admin-card important-dates-card"><h2>Important Dates</h2><p>Statutory deadlines ? May 2025</p>{dates.map(([title, date, tag]) => <div className="important-date" key={title}><span>{tag}</span><div><strong>{title}</strong><small>{date}</small></div><em>{tag}</em></div>)}</div></aside>
      </section>
      <div className="payroll-overview-note"><span>i</span><p>Note: PF and ESI contributions are calculated as per statutory rates and government regulations.</p><small>Data as of May 2025</small></div>
    </main></div></div>
  )
}

function _payrollAdminEsi() {
  const metrics = [['Total Employees', '256', 'Active Employees', 'users'], ['PF Enrolled', '240', '93.75% of Total', 'success'], ['ESI Enrolled', '186', '72.66% of Total', 'purple'], ['PF Payable', '?18,74,320', 'Employer + Employee', 'success'], ['ESI Payable', '?6,84,960', 'Employer Contribution', 'purple']]
  const locations = [['Bangalore', '98', '85', '82', '96.5%', 'good'], ['Mumbai', '62', '52', '48', '92.3%', 'warn'], ['Delhi', '45', '35', '32', '91.4%', 'good'], ['Hyderabad', '32', '10', '14', '85.0%', 'bad'], ['Chennai', '19', '4', '10', '100%', 'good']]
  const dates = [['ESI Payment Due', 'May 15, 2025', 'Due'], ['ESI Return Due', 'May 20, 2025', 'Upcoming'], ['ESI Challan Due', 'May 15, 2025', 'Due'], ['ESI Half Yearly Return', 'Jun 30, 2025', 'Upcoming']]
  return (
    <div className="employee-page payroll-admin-page"><div className="payroll-admin-shell">{_payrollAdminSidebar('employee-payroll-admin-pf-esi')}<main className="payroll-admin-main esi-page-main">
      {_payrollAdminTopbar('PF / ESI Overview', 'Manage Provident Fund and Employee State Insurance')}
      <section className="pfesi-metrics esi-metrics">{metrics.map(([label, value, note, tone]) => <div className="payroll-admin-card reimbursement-metric pfesi-metric" key={label}><div className={'payroll-admin-metric-icon ' + tone}>{tone === 'purple' ? 'E' : tone === 'success' ? '?' : 'U'}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</section>
      <section className="payroll-admin-card esi-contribution-card"><div className="reports-list-head"><div><h2>Contribution Overview</h2><p>May 2025</p></div></div><div className="contribution-tabs"><button type="button" onClick={() => _setView('employee-payroll-admin-pf-esi')}>Provident Fund (PF)</button><button type="button" className="active">Employee State Insurance (ESI)</button></div><div className="esi-total-heading"><strong>Total ESI Payable ? May 2025</strong><span>Across 186 enrolled employees</span><em>Month-on-month increase</em></div><div className="esi-contribution-grid"><div><span>Employer</span><strong>?5,47,968</strong><small>80% of total payable</small></div><div className="employee"><span>Employee</span><strong>?1,36,992</strong><small>20% of total payable</small></div><div className="applicable"><span>Applicable</span><strong>186</strong><small>ESI enrolled employees out of 256 total</small></div></div><div className="esi-warning-line"><span>!</span><p>ESI contributions are calculated at <strong>4.00% of gross salary</strong> ? 3.25% Employer + 0.75% Employee</p></div></section>
      <section className="esi-detail-grid"><div className="esi-left-column"><div className="payroll-admin-card esi-enrollment-card"><h2>ESI Enrollment Summary</h2><p>Distribution of ESI enrollment status</p><div className="esi-donut"><strong>256</strong><small>Total</small></div><div className="donut-legend"><p><i className="purple"></i>Active Enrolled</p><p><i className="gray"></i>Not Eligible</p><p><i className="amber"></i>Pending</p></div></div><div className="payroll-admin-card esi-summary-table"><h2>ESI Contribution Summary</h2><table><thead><tr><th>Component</th><th>Rate</th><th>Amount</th></tr></thead><tbody><tr><td>Employer Contribution</td><td>3.25%</td><td>?5,47,968</td></tr><tr><td>Employee Contribution</td><td>0.75%</td><td>?1,36,992</td></tr><tr><td><strong>Total Payable</strong></td><td><strong>4.00%</strong></td><td><strong>?6,84,960</strong></td></tr></tbody></table></div><div className="payroll-admin-card esi-location-card"><h2>ESI Compliance by Location</h2><table><thead><tr><th>Location</th><th>Total</th><th>Applic.</th><th>Enrolled</th><th>Compl.</th><th>Action</th></tr></thead><tbody>{locations.map(([city,total,app,enrolled,compl,tone]) => <tr key={city}><td>{city}</td><td>{total}</td><td>{app}</td><td>{enrolled}</td><td><span className={'location-compliance '+tone}>{compl}</span></td><td><button type="button">View</button></td></tr>)}</tbody></table></div></div><aside className="esi-right-column"><div className="payroll-admin-card compliance-status-card"><h2>Compliance Status</h2><div className="compliance-status good"><span>?</span><div><strong>PF Compliance</strong><small>Provident Fund ? May 2025</small></div><em>Compliant</em></div><div className="compliance-status good"><span>?</span><div><strong>ESI Compliance</strong><small>Employee State Insurance ? May 2025</small></div><em>Compliant</em></div></div><div className="payroll-admin-card esi-quick-card"><h2>Quick Actions</h2><div className="esi-quick-grid">{['Upload Returns','Payment Challan','Download Challan','Eligibility Report','Contribution Report','Compliance Calendar'].map((item,index)=><button type="button" key={item}><span>{index+1}</span>{item}</button>)}</div></div><div className="payroll-admin-card important-dates-card"><h2>Important Dates</h2>{dates.map(([title,date,status])=><div className="important-date" key={title}><span>ESI</span><div><strong>{title}</strong><small>{date}</small></div><em>{status}</em></div>)}</div></aside></section>
      <div className="esi-reminder"><span>!</span><p>Reminder: Ensure timely payment of ESI contributions and filing of returns to avoid penalties and interest.</p><button type="button">View Schedule</button></div>
    </main></div></div>
  )
}
function _hrDashboardIcon(icon) {
  if (icon === 'dashboard') return <path d="M4 11.2 10 5l6 6V17H4v-5.8Zm2 4h2.6v-3.3h2.8v3.3H14v-3.3L10 8.2 6 11.9v3.3Z" />
  if (icon === 'candidates') return <path d="M7.5 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5 1.2A2.2 2.2 0 1 0 12.5 6a2.2 2.2 0 0 0 0 5.2ZM4.2 16c.3-2.3 2-3.8 4.1-3.8 2.2 0 3.9 1.5 4.2 3.8H4.2Zm8 0c.2-1.6 1.4-2.8 3-2.8 1.6 0 2.8 1.2 3 2.8h-6Z" />
  if (icon === 'bgv') return <path d="M10 3.8 15 5.9v3.86c0 2.86-1.84 5.29-5 7-3.16-1.71-5-4.14-5-7V5.9l5-2.1Zm-.86 7.78 3.76-3.76 1.13 1.13-4.89 4.89-2.17-2.17 1.13-1.13 1.04 1.04Z" />
  if (icon === 'onboarding') return <path d="M10 5.2a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Zm-4.8 10c.34-2.3 2.24-3.84 4.8-3.84 1.63 0 3.05.63 3.98 1.75l2.58-2.58v2.08h1.6V7.8h-4.84v1.6h2.08l-2.4 2.4a6.54 6.54 0 0 0-2.99-.7c-3.47 0-6.08 2.04-6.4 5.1h7.6v-1H5.2Z" />
  if (icon === 'projects') return <path d="M6.2 3.8h7.6a1.4 1.4 0 0 1 1.4 1.4V7h1a1.4 1.4 0 0 1 1.4 1.4v6.4a1.4 1.4 0 0 1-1.4 1.4H3.8a1.4 1.4 0 0 1-1.4-1.4V8.4A1.4 1.4 0 0 1 3.8 7h1V5.2a1.4 1.4 0 0 1 1.4-1.4Zm0 1.6V7h7.6V5.4H6.2Zm2.3 5.1v1.2h3v-1.2h-3Z" />
  if (icon === 'analytics') return <path d="M5 15.5h2.2V9H5v6.5Zm3.9 0h2.2V6.2H8.9v9.3Zm3.9 0H15V11h-2.2v4.5Z" />
  if (icon === 'settings') return <path d="M10 4.8 11 3h2l1 1.8 1.8.6 1.8-1 1.4 1.4-1 1.8.6 1.8L21 10v2l-1.8 1 .6 1.8 1 1.8-1.4 1.4-1.8-1-1.8.6L13 21h-2l-1-1.8-1.8-.6-1.8 1-1.4-1.4 1-1.8L3 12v-2l1.8-1-.6-1.8-1-1.8L4.6 4l1.8 1 1.8-.6ZM12 15.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z" />
  return <path d="M10.9 15.4h2.2v-2.2h-2.2v2.2Zm1.1-11a4.2 4.2 0 0 0-4.2 4.2h2.2a2 2 0 1 1 4 0c0 1.5-2.2 1.8-2.2 4v.4H14v-.2c0-1.3 2.2-1.8 2.2-4.2A4.2 4.2 0 0 0 12 4.4Z" />
}

function _assetsSidebarIcon(icon) {
  if (icon === 'dashboard') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3.6 8.8 9.1 4.1a1.4 1.4 0 0 1 1.8 0l5.5 4.7V16a1 1 0 0 1-1 1h-3.1v-4.2H7.7V17H4.6a1 1 0 0 1-1-1V8.8Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  if (icon === 'profile') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="6.6" r="3" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4.4 16c.6-2.7 2.9-4.4 5.6-4.4s5 1.7 5.6 4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  if (icon === 'attendance') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="6.1" stroke="currentColor" strokeWidth="1.8" />
        <path d="M10 6.6v3.8l2.5 1.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  if (icon === 'calendar') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="3.5" y="4.5" width="13" height="12" rx="2.2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6.5 3v3M13.5 3v3M3.5 8h13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  if (icon === 'leave') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10.4 16.4c3.7 0 6.1-2.8 6.1-6.2 0-2.2-1.3-4.2-3.4-5-.4 1.9-1.8 3.5-3.9 4.5-1.8.9-3.8 1.2-5.4 1.2.4 3.2 2.8 5.5 6.6 5.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M8.1 7.3c.8-2 2.5-3.5 4.8-3.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  if (icon === 'payroll') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="4" y="3.5" width="12" height="13" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M7 7.2h6M7 10.1h6M7 13h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  if (icon === 'assets') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 3.5 15.7 6.7v6.6L10 16.5l-5.7-3.2V6.7L10 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M4.3 6.8 10 10l5.7-3.2M10 10v6.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.2 7.6a2 2 0 1 1 3.3 1.6c-.9.8-1.5 1.2-1.5 2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10" cy="14.2" r="0.9" fill="currentColor" />
    </svg>
  )
}

const hrSidebarNavSections = [
  ['Main', [
    ['Dashboard', 'dashboard', 'hr-dashboard'],
    ['Candidates', 'candidates', 'hr-candidates'],
    ['BGV', 'bgv', 'hr-bgv'],
    ['Onboarding', 'onboarding', 'hr-onboarding'],
    ['Projects', 'projects', 'hr-candidates'],
    ['Analytics', 'analytics', 'hr-analytics'],
    ['Settings', 'settings', 'hr-dashboard'],
    ['Help', 'help', 'hr-dashboard'],
  ]],
]

function _hrMetricCardIcon(icon) {
  if (icon === 'candidates') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M7 8.2a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z" fill="currentColor" />
        <path d="M13 7.8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" fill="currentColor" opacity=".85" />
        <path d="M4.6 13.8c.25-1.7 1.57-2.8 3.14-2.8 1.56 0 2.88 1.1 3.13 2.8H4.6Z" fill="currentColor" />
        <path d="M10.7 13.8c.18-1.2 1.12-2 2.3-2 1.17 0 2.1.8 2.28 2h-4.58Z" fill="currentColor" opacity=".85" />
      </svg>
    )
  }

  if (icon === 'shield') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 4.1 14.2 5.8v3.25c0 2.4-1.54 4.45-4.2 5.95-2.66-1.5-4.2-3.54-4.2-5.95V5.8L10 4.1Z" fill="currentColor" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M8.1 8.35a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2Z" fill="currentColor" />
      <path d="M4.9 14.65c.26-1.8 1.63-3 3.26-3 1.62 0 3 1.2 3.25 3H4.9Z" fill="currentColor" />
      <path d="M13.95 6.1v1.55h1.55v1.1h-1.55v1.55h-1.1V8.75H11.3v-1.1h1.55V6.1h1.1Z" fill="currentColor" />
    </svg>
  )
}

function _hrDashboardPage() {
  const navSections = hrSidebarNavSections
  const overviewCards = [
    ['Total Candidates', '1,284', '+12%', 'candidates'],
    ['BGV In Progress', '89', '+5%', 'shield'],
    ['New Employees', '12', '+8%', 'spark'],
  ]
  const pipeline = [
    ['Applied', 440, 'slate'],
    ['Interviewing', 280, 'gray'],
    ['Offer', 120, 'blue'],
    ['BGV', 90, 'amber'],
    ['Onboarded', 45, 'green'],
  ]
  const pipelineAxis = ['400', '300', '200', '100', '0']
  const pipelineMax = 450
  const statusLegend = [
    ['Accepted', 'green'],
    ['Pending', 'amber'],
    ['Rejected', 'red'],
  ]
  const activities = [
    ['John Doe accepted the offer for Senior Software Engineer.', '2 hours ago', 'success'],
    ['BGV completed for Sarah Smith. Ready for onboarding.', '5 hours ago', 'info'],
    ['Offer letter sent to Priya Nair for Product Designer role.', 'Yesterday', 'violet'],
  ]
  return (
    <div className="employee-page hr-dashboard-page">
      <div className="hr-dashboard-shell">
        <aside className="hr-dashboard-sidebar">
          <div className="hr-dashboard-brand">
            <div className="hr-dashboard-brand-mark">C</div>
            <strong>Candidate Portal</strong>
          </div>
          <nav className="hr-dashboard-nav" aria-label="HR dashboard navigation">
            {navSections.map(([title, links]) => (
              <div className="hr-dashboard-nav-section" key={title}>
                <span>{title}</span>
                {links.map(([label, icon, targetView]) => (
                  <button type="button" key={label} className={`hr-dashboard-nav-item ${targetView === 'hr-dashboard' && label === 'Dashboard' ? 'active' : ''}`} onClick={() => _setView(targetView)}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{_hrDashboardIcon(icon)}</svg>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="hr-dashboard-profile">
            <div className="hr-dashboard-profile-avatar">{userInitial}</div>
            <div>
              <strong>HR Manager</strong>
              <span>Admin</span>
            </div>
            <button type="button" className="hr-dashboard-profile-menu" aria-label="Profile options">...</button>
          </div>
          <button type="button" className="hr-dashboard-logout-btn" onClick={v}>Logout</button>
        </aside>

        <main className="hr-dashboard-main">
          <header className="hr-dashboard-topbar">
            <div className="hr-dashboard-search">
              <input type="text" placeholder="Search candidates, jobs..." />
            </div>
            <div className="hr-dashboard-topbar-actions">
              <button type="button" className="hr-dashboard-alert-btn" aria-label="Notifications">
                <span className="hr-dashboard-alert-dot"></span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5a3 3 0 0 0-3 3v1.2c0 .6-.2 1.2-.5 1.7L5.6 12h8.8l-.9-1.6a3.4 3.4 0 0 1-.5-1.7V7.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.6 14a1.6 1.6 0 0 0 2.8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div className="hr-dashboard-user-chip">
                <div className="hr-dashboard-user-avatar">{userInitial}</div>
                <div>
                  <strong>{displayName || 'HR Manager'}</strong>
                  <span>HR Manager</span>
                </div>
                <span className="hr-dashboard-user-caret" aria-hidden="true">âŒ„</span>
              </div>
            </div>
          </header>

          <section className="hr-dashboard-head">
            <div>
              <span>HR Dashboard: Overview</span>
              <h1>Dashboard Overview</h1>
              <p>Here's what's happening in your onboarding pipeline.</p>
            </div>
            <button type="button" className="hr-dashboard-range-btn">
              <span className="hr-dashboard-range-icon" aria-hidden="true"></span>
              Last 30 Days
            </button>
          </section>

          <section className="hr-dashboard-metrics">
            {overviewCards.map(([label, value, change, icon]) => (
              <article className="hr-metric-card" key={label}>
                <div className={`hr-metric-icon ${icon}`}>
                  {_hrMetricCardIcon(icon)}
                </div>
                <div className="hr-metric-trend">{change}</div>
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </section>

          <section className="hr-dashboard-chart-grid">
            <article className="hr-panel-card">
              <div className="hr-panel-head">
                <strong>Onboarding Pipeline</strong>
                <button type="button">...</button>
              </div>
              <div className="hr-bar-chart">
                <div className="hr-bar-axis">
                  {pipelineAxis.map((tick) => (
                    <span key={tick}>{tick}</span>
                  ))}
                </div>
                <div className="hr-bar-grid" aria-hidden="true">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                {pipeline.map(([label, value, tone]) => (
                  <div className="hr-bar-col" key={label}>
                    <div className="hr-bar-track">
                      <div className={`hr-bar hr-bar-${tone}`} style={{ height: `${Math.max((value / pipelineMax) * 100, 8)}%` }}></div>
                    </div>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="hr-panel-card">
              <div className="hr-panel-head">
                <strong>Candidate Status Distribution</strong>
                <button type="button">...</button>
              </div>
              <div className="hr-donut-wrap">
                <div className="hr-donut-chart"></div>
                <div className="hr-donut-legend">
                  {statusLegend.map(([label, tone]) => (
                    <span key={label}><i className={tone}></i>{label}</span>
                  ))}
                </div>
              </div>
            </article>
          </section>

          <section className="hr-panel-card hr-activity-card">
            <div className="hr-panel-head">
              <strong>Recent Activity</strong>
              <button type="button" className="hr-link-btn">View All</button>
            </div>
            <div className="hr-activity-list">
              {activities.map(([text, time, tone]) => (
                <div className="hr-activity-item" key={text}>
                  <span className={`hr-activity-dot ${tone}`}></span>
                  <div>
                    <strong>{text}</strong>
                    <small>{time}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

function _hrCandidatesPage() {
  const navSections = hrSidebarNavSections
  const filters = ['All Projects', 'All Roles', 'All Locations', 'All Managers']
  const candidates = [
    ['John Doe', 'john.doe@email.com', 'John Doe', 'Senior Software Engineer', 'Project Alpha', 'New York, NY', 'James Carter', 'Offer Accepted'],
    ['Sarah Smith', 'sarah.smith@email.com', 'Sarah Smith', 'Product Designer', 'Project Beta', 'San Francisco, CA', 'Lisa Monroe', 'BGV Pending'],
    ['Michael Brown', 'm.brown@email.com', 'Michael Brown', 'Data Analyst', 'Project Gamma', 'Austin, TX', 'Robert Singh', 'Interviewing'],
    ['Emily Davis', 'e.davis@email.com', 'Emily Davis', 'DevOps Engineer', 'Project Alpha', 'Remote', 'Angela Wu', 'Onboarded'],
    ['David Kim', 'd.kim@email.com', 'David Kim', 'Project Manager', 'Project Delta', 'London, UK', 'James Carter', 'Offer Declined'],
    ['Priya Patel', 'p.patel@email.com', 'Priya Patel', 'UX Researcher', 'Project Beta', 'San Francisco, CA', 'Lisa Monroe', 'BGV Pending'],
    ['Carlos Mendez', 'c.mendez@email.com', 'Carlos Mendez', 'Backend Engineer', 'Project Gamma', 'Austin, TX', 'Robert Singh', 'Interviewing'],
    ['Nina Osei', 'n.osei@email.com', 'Nina Osei', 'HR Business Partner', 'Project Delta', 'New York, NY', 'Angela Wu', 'Onboarded'],
    ['Alex Johnson', 'a.johnson@email.com', 'Alex Johnson', 'Frontend Developer', 'Project Epsilon', 'Remote', 'James Carter', 'Offer Sent'],
  ]
  return (
    <div className="employee-page hr-dashboard-page">
      <div className="hr-dashboard-shell">
        <aside className="hr-dashboard-sidebar">
          <div className="hr-dashboard-brand">
            <div className="hr-dashboard-brand-mark">C</div>
            <strong>Candidate Portal</strong>
          </div>
          <nav className="hr-dashboard-nav" aria-label="HR dashboard navigation">
            {navSections.map(([title, links]) => (
              <div className="hr-dashboard-nav-section" key={title}>
                <span>{title}</span>
                {links.map(([label, icon, targetView]) => (
                  <button type="button" key={label} className={`hr-dashboard-nav-item ${label === 'Candidates' ? 'active' : ''}`} onClick={() => _setView(targetView)}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{_hrDashboardIcon(icon)}</svg>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="hr-dashboard-profile">
            <div className="hr-dashboard-profile-avatar">{userInitial}</div>
            <div>
              <strong>HR Manager</strong>
              <span>Admin</span>
            </div>
            <button type="button" className="hr-dashboard-profile-menu" aria-label="Profile options">...</button>
          </div>
          <button type="button" className="hr-dashboard-logout-btn" onClick={v}>Logout</button>
        </aside>

        <main className="hr-dashboard-main">
          <header className="hr-dashboard-topbar">
            <div className="hr-dashboard-search">
              <input type="text" placeholder="Search candidates, jobs..." />
            </div>
            <div className="hr-dashboard-topbar-actions">
              <button type="button" className="hr-dashboard-alert-btn" aria-label="Notifications">
                <span className="hr-dashboard-alert-dot"></span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5a3 3 0 0 0-3 3v1.2c0 .6-.2 1.2-.5 1.7L5.6 12h8.8l-.9-1.6a3.4 3.4 0 0 1-.5-1.7V7.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.6 14a1.6 1.6 0 0 0 2.8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div className="hr-dashboard-user-chip">
                <div className="hr-dashboard-user-avatar">{userInitial}</div>
                <div>
                  <strong>{displayName || 'HR Manager'}</strong>
                  <span>HR Manager</span>
                </div>
                <span className="hr-dashboard-user-caret" aria-hidden="true">âŒ„</span>
              </div>
            </div>
          </header>

          <section className="hr-dashboard-head">
            <div>
              <h1>Candidate Management</h1>
              <p>Manage and track all candidates across your hiring pipeline.</p>
            </div>
            <button type="button" className="hr-primary-action-btn">
              <span aria-hidden="true">+</span>
              Add Candidate
            </button>
          </section>

          <section className="hr-panel-card hr-candidates-card hr-candidates-figma-card">
            <div className="hr-candidates-filters">
              <div className="hr-candidates-search-inline">
                <span aria-hidden="true">âŒ•</span>
                <input type="text" placeholder="Search by name, email..." />
              </div>
              {filters.map((filter) => (
                <button type="button" className="hr-candidates-filter-btn" key={filter}>
                  {filter}
                  <span aria-hidden="true">âŒ„</span>
                </button>
              ))}
              <button type="button" className="hr-candidates-filter-btn hr-candidates-filter-compact">
                <span aria-hidden="true">â‰¡</span>
                Filters
              </button>
            </div>

            <div className="hr-candidates-table-head">
              <div className="hr-candidates-list-title">
                <input type="checkbox" aria-label="Select all candidates" />
                <strong>All Candidates</strong>
                <span>1,284</span>
              </div>
              <div className="hr-candidates-table-actions">
                <button type="button" className="hr-candidates-table-btn">Sort</button>
                <button type="button" className="hr-candidates-table-btn">Export</button>
              </div>
            </div>

            <div className="hr-candidates-table-wrap">
              <table className="hr-candidates-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>Candidate</th>
                    <th>Role</th>
                    <th>Project</th>
                    <th>Location</th>
                    <th>Manager</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map(([key, email, name, role, project, location, manager, status]) => (
                    <tr key={key}>
                      <td><input type="checkbox" aria-label={`Select ${name}`} /></td>
                      <td>
                        <div className="hr-candidate-person">
                          <div className="hr-candidate-avatar">{name.charAt(0)}</div>
                          <div>
                            <strong>{name}</strong>
                            <span>{email}</span>
                          </div>
                        </div>
                      </td>
                      <td>{role}</td>
                      <td>{project}</td>
                      <td>{location}</td>
                      <td>
                        <div className="hr-candidate-manager">
                          <div className="hr-candidate-manager-avatar">{manager.charAt(0)}</div>
                          <span>{manager}</span>
                        </div>
                      </td>
                      <td><span className={`hr-candidate-pill ${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</span></td>
                      <td>
                        <div className="hr-candidate-actions">
                          <button type="button" aria-label={`View ${name}`} onClick={() => _setView('hr-candidate-detail')}>
                            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                              <path d="M1.8 10s2.9-5 8.2-5 8.2 5 8.2 5-2.9 5-8.2 5-8.2-5-8.2-5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                              <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.8" />
                            </svg>
                          </button>
                          <button type="button" aria-label={`Edit ${name}`}>
                            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                              <path d="M11.8 4.2H6.4A2.2 2.2 0 0 0 4.2 6.4v7.2a2.2 2.2 0 0 0 2.2 2.2h7.2a2.2 2.2 0 0 0 2.2-2.2v-5.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="m14.1 3.6 2.3 2.3M8.9 12.9l1.9-.4 5.4-5.4a1.6 1.6 0 1 0-2.3-2.3l-5.4 5.4-.4 1.9.8.8Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                          <button type="button" className="danger" aria-label={`Delete ${name}`}>
                            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                              <path d="M4.8 6.2h10.4M8 3.8h4M7.2 8.2v6M10 8.2v6M12.8 8.2v6M6.6 6.2l.5 9a1.4 1.4 0 0 0 1.4 1.3h2.9a1.4 1.4 0 0 0 1.4-1.3l.5-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

function _hrCandidateDetailPage() {
  const navSections = hrSidebarNavSections
  const tabs = ['Profile', 'Documents', 'BGV', 'Offer', 'Assignment']
  const timeline = [
    ['Offer Accepted', 'Candidate confirmed acceptance via portal', 'Completed', 'Apr 10, 2025 Â· 2:45 PM', 'green', 'check'],
    ['Offer Letter Sent', 'Offer letter dispatched via DocuSign', 'Sent', 'Apr 8, 2025 Â· 10:15 AM', 'violet', 'mail'],
    ['BGV Cleared', 'Background verification completed successfully', 'Cleared', 'Apr 5, 2025 Â· 4:00 PM', 'green', 'shield'],
    ['Interview Cleared', 'All 3 interview rounds passed with strong feedback', 'Passed', 'Mar 29, 2025 Â· 11:30 AM', 'blue', 'users'],
    ['Assignment Submitted', 'Design challenge completed and submitted', 'Reviewed', 'Mar 20, 2025 Â· 9:00 AM', 'amber', 'clipboard'],
    ['Screening Call', 'Initial HR screening call completed', 'Done', 'Mar 16, 2025 Â· 3:30 PM', 'slate', 'phone'],
    ['Application Received', 'Candidate applied via company careers page', 'Received', 'Mar 12, 2025 Â· 8:00 AM', 'blue', 'file'],
  ]
  const education = [
    ['Bachelor of Design â€” Human-Computer Interaction', 'Stanford University, California', 'GPA 3.9 / 4.0 Â· Thesis: Inclusive Design Systems', '2010â€”2014'],
    ['Master of Science â€” Product Design', 'Carnegie Mellon University, Pittsburgh', 'GPA 3.8 / 4.0', '2014â€”2016'],
  ]

  return (
    <div className="employee-page hr-dashboard-page hr-candidate-detail-page">
      <div className="hr-dashboard-shell">
        <aside className="hr-dashboard-sidebar">
          <div className="hr-dashboard-brand">
            <div className="hr-dashboard-brand-mark">C</div>
            <strong>Candidate Portal</strong>
          </div>
          <nav className="hr-dashboard-nav" aria-label="HR dashboard navigation">
            {navSections.map(([title, links]) => (
              <div className="hr-dashboard-nav-section" key={title}>
                <span>{title}</span>
                {links.map(([label, icon, targetView]) => (
                  <button type="button" key={label} className={`hr-dashboard-nav-item ${label === 'Candidates' ? 'active' : ''}`} onClick={() => _setView(targetView)}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{_hrDashboardIcon(icon)}</svg>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="hr-dashboard-profile">
            <div className="hr-dashboard-profile-avatar">{userInitial}</div>
            <div>
              <strong>HR Manager</strong>
              <span>Admin</span>
            </div>
            <button type="button" className="hr-dashboard-profile-menu" aria-label="Profile options">...</button>
          </div>
          <button type="button" className="hr-dashboard-logout-btn" onClick={v}>Logout</button>
        </aside>

        <main className="hr-dashboard-main">
          <header className="hr-dashboard-topbar">
            <div className="hr-candidate-detail-breadcrumbs">
              <span>Candidates</span>
              <span>â€º</span>
              <strong>John Doe</strong>
            </div>
            <div className="hr-dashboard-search">
              <input type="text" placeholder="Search candidates, jobs..." />
            </div>
            <div className="hr-dashboard-topbar-actions">
              <button type="button" className="hr-dashboard-alert-btn" aria-label="Notifications">
                <span className="hr-dashboard-alert-dot"></span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5a3 3 0 0 0-3 3v1.2c0 .6-.2 1.2-.5 1.7L5.6 12h8.8l-.9-1.6a3.4 3.4 0 0 1-.5-1.7V7.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.6 14a1.6 1.6 0 0 0 2.8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div className="hr-dashboard-user-chip">
                <div className="hr-dashboard-user-avatar">{userInitial}</div>
                <div>
                  <strong>HR Manager</strong>
                  <span>Admin</span>
                </div>
                <span className="hr-dashboard-user-caret" aria-hidden="true">âŒ„</span>
              </div>
            </div>
          </header>

          <section className="hr-candidate-detail-layout">
            <div className="hr-candidate-detail-main">
              <article className="hr-panel-card hr-candidate-hero">
                <div className="hr-candidate-hero-top">
                  <div className="hr-candidate-hero-person">
                    <div className="hr-candidate-hero-avatar">JD</div>
                    <div>
                      <div className="hr-candidate-hero-name-row">
                        <strong>John Doe</strong>
                        <span className="hr-candidate-detail-status">In Progress</span>
                      </div>
                      <p>Senior Product Designer</p>
                      <div className="hr-candidate-hero-meta">
                        <span>Project Beta</span>
                        <span>San Francisco, CA</span>
                        <span>Applied Mar 12, 2025</span>
                        <span>Lisa Monroe</span>
                      </div>
                    </div>
                  </div>
                  <div className="hr-candidate-hero-actions">
                    <button type="button" className="hr-system-btn">Edit</button>
                    <button type="button" className="hr-primary-action-btn">Send Offer</button>
                  </div>
                </div>
                <div className="hr-candidate-stage-row">
                  <div className="hr-candidate-stage-item done">
                    <span className="hr-candidate-stage-node"><i>âœ“</i></span>
                    <label>Application</label>
                  </div>
                  <span className="hr-candidate-stage-connector done" aria-hidden="true"></span>
                  <div className="hr-candidate-stage-item done">
                    <span className="hr-candidate-stage-node"><i>âœ“</i></span>
                    <label>Interview</label>
                  </div>
                  <span className="hr-candidate-stage-connector done" aria-hidden="true"></span>
                  <div className="hr-candidate-stage-item done">
                    <span className="hr-candidate-stage-node"><i>âœ“</i></span>
                    <label>BGV</label>
                  </div>
                  <span className="hr-candidate-stage-connector active" aria-hidden="true"></span>
                  <div className="hr-candidate-stage-item active">
                    <span className="hr-candidate-stage-node">
                      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d="M7 4.5h4l2.5 2.5v6.8A1.2 1.2 0 0 1 12.3 15H7A1.2 1.2 0 0 1 5.8 13.8V5.7A1.2 1.2 0 0 1 7 4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
                        <path d="M11 4.8V7h2.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
                        <path d="M8 10.2h3.6M8 12.4h2.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                      </svg>
                    </span>
                    <label>Offer</label>
                  </div>
                  <span className="hr-candidate-stage-connector" aria-hidden="true"></span>
                  <div className="hr-candidate-stage-item">
                    <span className="hr-candidate-stage-node">
                      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <rect x="5.4" y="4.8" width="9.2" height="10.6" rx="2" stroke="currentColor" strokeWidth="1.8"/>
                        <path d="M8.3 4.8h3.4V4.1A1.1 1.1 0 0 0 10.6 3h-1.2a1.1 1.1 0 0 0-1.1 1.1v.7Z" stroke="currentColor" strokeWidth="1.8"/>
                        <path d="m8.3 10.2 1.2 1.2 2.4-2.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span>
                    <label>Onboarding</label>
                  </div>
                </div>
              </article>

              <div className="hr-candidate-tabs">
                {tabs.map((tab, index) => (
                  <button type="button" key={tab} className={index === 0 ? 'active' : ''}>{tab}</button>
                ))}
              </div>

              <article className="hr-panel-card hr-candidate-section">
                <div className="hr-candidate-section-head">
                  <strong>Personal Information</strong>
                  <button type="button">Edit</button>
                </div>
                <div className="hr-candidate-info-grid">
                  <div><span>Email Address</span><strong>john.doe@email.com</strong></div>
                  <div><span>Phone Number</span><strong>+1 (415) 555-0192</strong></div>
                  <div><span>Date of Birth</span><strong>April 15, 1992</strong></div>
                  <div><span>Address</span><strong>742 Evergreen Terrace, San Francisco, CA 94110</strong></div>
                  <div><span>LinkedIn</span><strong>linkedin.com/in/johndoe</strong></div>
                  <div><span>Portfolio</span><strong>johndoe.design</strong></div>
                </div>
              </article>

              <article className="hr-panel-card hr-candidate-section">
                <div className="hr-candidate-section-head">
                  <strong>Education</strong>
                  <button type="button">Edit</button>
                </div>
                <div className="hr-candidate-education-list">
                  {education.map(([title, school, note, years]) => (
                    <div className="hr-candidate-education-item" key={title}>
                      <div>
                        <strong>{title}</strong>
                        <p>{school}</p>
                        <small>{note}</small>
                      </div>
                      <span>{years}</span>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <aside className="hr-candidate-timeline-panel hr-panel-card">
              <div className="hr-candidate-section-head">
                <strong>Activity Timeline</strong>
                <button type="button">+</button>
              </div>
              <div className="hr-candidate-timeline-list">
                {timeline.map(([title, text, tag, meta, tone, icon]) => (
                  <div className="hr-candidate-timeline-item" key={title}>
                    <div className={`hr-candidate-timeline-dot ${tone}`}>
                      {icon === 'check' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5.5 10.2 2.8 2.8 6.2-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      ) : null}
                      {icon === 'mail' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 6.5h11a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.8"/><path d="m5 7 5 4 5-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      ) : null}
                      {icon === 'shield' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3.8 14.5 5.6v3.6c0 2.4-1.5 4.5-4.5 6-3-1.5-4.5-3.6-4.5-6V5.6L10 3.8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                      ) : null}
                      {icon === 'users' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2.3" stroke="currentColor" strokeWidth="1.8"/><circle cx="13.2" cy="10" r="1.9" stroke="currentColor" strokeWidth="1.8"/><path d="M4.7 14c.4-1.8 1.8-2.9 3.4-2.9 1.6 0 3 .9 3.4 2.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M11.5 14c.2-1.2 1.2-2 2.4-2 1.1 0 2 .7 2.3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                      ) : null}
                      {icon === 'clipboard' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="5" y="5.5" width="10" height="10.5" rx="1.8" stroke="currentColor" strokeWidth="1.8"/><path d="M8 5.5h4V4.4A1.4 1.4 0 0 0 10.6 3h-1.2A1.4 1.4 0 0 0 8 4.4v1.1Z" stroke="currentColor" strokeWidth="1.8"/><path d="M8 9h4M8 12h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                      ) : null}
                      {icon === 'phone' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7.3 4.8c.3-.3.8-.4 1.2-.2l1.5.9c.4.2.6.7.4 1.1l-.6 1.4c.7 1.4 1.8 2.5 3.2 3.2l1.4-.6c.4-.2.9 0 1.1.4l.9 1.5c.2.4.1.9-.2 1.2l-1 1c-.5.5-1.3.7-2 .5-2.1-.6-4-1.8-5.5-3.4s-2.8-3.4-3.4-5.5c-.2-.7 0-1.4.5-2l1-1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                      ) : null}
                      {icon === 'file' ? (
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6 4.2h5l3 3v8.6A1.2 1.2 0 0 1 12.8 17H6a1.2 1.2 0 0 1-1.2-1.2V5.4A1.2 1.2 0 0 1 6 4.2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M11 4.5V8h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                      ) : null}
                    </div>
                    <div>
                      <strong>{title}</strong>
                      <p>{text}</p>
                      <span className={`hr-candidate-timeline-tag ${tone}`}>{tag}</span>
                      <small>{meta}</small>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hr-candidate-timeline-input">
                <input type="text" placeholder="Add a note or update..." />
                <button type="button">â†’</button>
              </div>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function _hrAnalyticsPage() {
  const navSections = hrSidebarNavSections
  const metricCards = [
    ['Avg. Time to Hire', '18', 'Days', 'â†“ -2 days from last month', '+ 2 days', 'blue'],
    ['Offer Acceptance Rate', '84', '%', 'â†‘ +3% from last month', 'â†‘ 3%', 'green'],
    ['BGV Turnaround Time', '5.2', 'Days', 'â†“ -0.5 days from last month', 'â†“ 0.5 days', 'violet'],
  ]
  const deptBars = [
    ['Engineering', 38],
    ['Sales', 23],
    ['Marketing', 19],
    ['HR', 12],
    ['Finance', 8],
  ]
  const sources = [
    ['LinkedIn', '42%', 'blue'],
    ['Referrals', '28%', 'green'],
    ['Careers Page', '20%', 'amber'],
    ['Agencies', '10%', 'violet'],
  ]

  return (
    <div className="employee-page hr-dashboard-page hr-analytics-page">
      <div className="hr-dashboard-shell">
        <aside className="hr-dashboard-sidebar">
          <div className="hr-dashboard-brand">
            <div className="hr-dashboard-brand-mark">C</div>
            <strong>Candidate Portal</strong>
          </div>
          <nav className="hr-dashboard-nav" aria-label="HR dashboard navigation">
            {navSections.map(([title, links]) => (
              <div className="hr-dashboard-nav-section" key={title}>
                <span>{title}</span>
                {links.map(([label, icon, targetView]) => (
                  <button type="button" key={label} className={`hr-dashboard-nav-item ${label === 'Analytics' ? 'active' : ''}`} onClick={() => _setView(targetView)}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{_hrDashboardIcon(icon)}</svg>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="hr-dashboard-profile">
            <div className="hr-dashboard-profile-avatar">{userInitial}</div>
            <div>
              <strong>HR Manager</strong>
              <span>Admin</span>
            </div>
            <button type="button" className="hr-dashboard-profile-menu" aria-label="Profile options">...</button>
          </div>
          <button type="button" className="hr-dashboard-logout-btn" onClick={v}>Logout</button>
        </aside>

        <main className="hr-dashboard-main">
          <header className="hr-dashboard-topbar">
            <div className="hr-dashboard-search">
              <input type="text" placeholder="Search candidates, jobs..." />
            </div>
            <div className="hr-dashboard-topbar-actions">
              <button type="button" className="hr-dashboard-alert-btn" aria-label="Notifications">
                <span className="hr-dashboard-alert-dot"></span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5a3 3 0 0 0-3 3v1.2c0 .6-.2 1.2-.5 1.7L5.6 12h8.8l-.9-1.6a3.4 3.4 0 0 1-.5-1.7V7.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.6 14a1.6 1.6 0 0 0 2.8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div className="hr-dashboard-user-chip">
                <div className="hr-dashboard-user-avatar">{userInitial}</div>
                <div>
                  <strong>HR Manager</strong>
                  <span>Admin</span>
                </div>
                <span className="hr-dashboard-user-caret" aria-hidden="true">âŒ„</span>
              </div>
            </div>
          </header>

          <section className="hr-dashboard-head">
            <div>
              <h1>Analytics & Reports</h1>
              <p>Track hiring performance, sourcing effectiveness, and onboarding metrics.</p>
            </div>
            <div className="hr-analytics-head-actions">
              <button type="button" className="hr-dashboard-range-btn">Last 30 Days</button>
              <button type="button" className="hr-primary-action-btn hr-analytics-download-btn">Download Report</button>
            </div>
          </section>

          <section className="hr-analytics-metrics">
            {metricCards.map(([label, value, unit, note, trend, tone]) => (
              <article className="hr-panel-card hr-analytics-metric-card" key={label}>
                <div className={`hr-analytics-metric-icon ${tone}`}>
                  {tone === 'blue' ? (
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2"/>
                      <path d="M10 6.2v4.1l2.8 1.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  ) : null}
                  {tone === 'green' ? (
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M5.2 8.8 7.4 11c.7.7 1.8.7 2.5 0l1.5-1.5c.7-.7 1.8-.7 2.5 0l1.7 1.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M4.4 7.4v5.2M15.6 7.4v5.2M8.4 8.2l1.2-1.2c.8-.8 2-.8 2.8 0l3.2 3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  ) : null}
                  {tone === 'violet' ? (
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M10 3.8 14.8 5.7v3.7c0 2.5-1.6 4.7-4.8 6.3-3.2-1.6-4.8-3.8-4.8-6.3V5.7L10 3.8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
                    </svg>
                  ) : null}
                </div>
                <span className={`hr-analytics-trend ${tone}`}>{trend}</span>
                <p>{label}</p>
                <strong>{value} <small>{unit}</small></strong>
                <em>{note}</em>
              </article>
            ))}
          </section>

          <section className="hr-analytics-grid">
            <article className="hr-panel-card hr-analytics-chart-card">
              <div className="hr-candidate-section-head">
                <div>
                  <strong>Department-wise Onboarding</strong>
                  <p>Employees onboarded per department this period</p>
                </div>
                <button type="button">Last 30 Days</button>
              </div>
              <div className="hr-analytics-bars">
                {deptBars.map(([label, value]) => (
                  <div className="hr-analytics-bar-row" key={label}>
                    <span>{label}</span>
                    <div className="hr-analytics-bar-track">
                      <div className="hr-analytics-bar-fill" style={{ width: `${value * 2.1}%` }}></div>
                    </div>
                    <small>{value} hires</small>
                  </div>
                ))}
              </div>
            </article>

            <article className="hr-panel-card hr-analytics-donut-card">
              <div className="hr-candidate-section-head">
                <div>
                  <strong>Source of Hire</strong>
                  <p>Breakdown by recruiting channel</p>
                </div>
              </div>
              <div className="hr-analytics-donut-wrap">
                <div className="hr-analytics-donut"></div>
                <div className="hr-analytics-donut-legend">
                  {sources.map(([label, value, tone]) => (
                    <span key={label}><i className={tone}></i>{label} {value}</span>
                  ))}
                </div>
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  )
}

function _hrBgvPage() {
  const navSections = hrSidebarNavSections
  const candidates = [
    ['Aditya Sharma', 'Senior Product Designer', 'Aadhar Â· PAN Â· Degree', '2 of 3 done', 'In Review', 'active'],
    ['Priya Menon', 'Frontend Engineer', 'Aadhar Â· Passport', '0 of 3 done', 'Pending', ''],
    ['Rohan Gupta', 'DevOps Engineer', 'PAN Â· Employment', 'Mismatch found', 'Flagged', ''],
    ['Sneha Joshi', 'Data Analyst', 'Aadhar Â· Degree', '0 of 3 done', 'Pending', ''],
    ['Vikram Nair', 'Backend Developer', 'Aadhar Â· PAN Â· Exp', '2 of 3 done', 'In Review', ''],
    ['Ananya Rao', 'UX Researcher', 'Aadhar Â· Offer Letter', '0 of 3 done', 'Pending', ''],
    ['Karan Mehta', 'Product Manager', 'PAN Â· Degree', '1 of 3 done', 'In Review', ''],
  ]
  const checklist = [
    ['Name matches', 'Aditya Sharma â€” exact match', 'green'],
    ['DOB matches', '15 Jun 1993', 'green'],
    ['UID number valid', 'Manual verification needed', 'amber'],
    ['Document is clear', 'High resolution, no blur', 'green'],
    ['Photo visible', 'Candidate photo present', 'green'],
    ['Address matches', 'Mismatch detected', 'red'],
    ['Document not expired', 'Valid, no expiry issue', 'green'],
    ['QR code scannable', 'Pending QR scan check', 'amber'],
  ]

  return (
    <div className="employee-page hr-dashboard-page hr-bgv-page">
      <div className="hr-dashboard-shell">
        <aside className="hr-dashboard-sidebar">
          <div className="hr-dashboard-brand">
            <div className="hr-dashboard-brand-mark">C</div>
            <strong>Candidate Portal</strong>
          </div>
          <nav className="hr-dashboard-nav" aria-label="HR dashboard navigation">
            {navSections.map(([title, links]) => (
              <div className="hr-dashboard-nav-section" key={title}>
                <span>{title}</span>
                {links.map(([label, icon, targetView]) => (
                  <button type="button" key={label} className={`hr-dashboard-nav-item ${label === 'BGV' ? 'active' : ''}`} onClick={() => _setView(targetView)}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{_hrDashboardIcon(icon)}</svg>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="hr-dashboard-profile">
            <div className="hr-dashboard-profile-avatar">{userInitial}</div>
            <div>
              <strong>HR Manager</strong>
              <span>Admin</span>
            </div>
            <button type="button" className="hr-dashboard-profile-menu" aria-label="Profile options">...</button>
          </div>
          <button type="button" className="hr-dashboard-logout-btn" onClick={v}>Logout</button>
        </aside>

        <main className="hr-dashboard-main">
          <header className="hr-dashboard-topbar">
            <div className="hr-onboarding-navbar-left">
              <div className="hr-onboarding-navbar-title">
                <span className="hr-onboarding-navbar-icon">ðŸ›¡</span>
                <strong>Background Verification</strong>
              </div>
              <span className="hr-onboarding-header-pill">8 candidates pending</span>
            </div>
            <div className="hr-dashboard-topbar-actions">
              <div className="hr-dashboard-search">
                <input type="text" placeholder="Search candidates..." />
              </div>
              <button type="button" className="hr-candidates-table-btn">Filter</button>
              <button type="button" className="hr-dashboard-alert-btn" aria-label="Notifications">
                <span className="hr-dashboard-alert-dot"></span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5a3 3 0 0 0-3 3v1.2c0 .6-.2 1.2-.5 1.7L5.6 12h8.8l-.9-1.6a3.4 3.4 0 0 1-.5-1.7V7.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.6 14a1.6 1.6 0 0 0 2.8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div className="hr-dashboard-user-chip">
                <div className="hr-dashboard-user-avatar">{userInitial}</div>
                <div>
                  <strong>HR Manager</strong>
                  <span>Admin</span>
                </div>
                <span className="hr-dashboard-user-caret" aria-hidden="true">âŒ„</span>
              </div>
            </div>
          </header>

          <section className="hr-bgv-layout">
            <aside className="hr-panel-card hr-bgv-sidebar-list">
              <div className="hr-candidate-section-head">
                <div>
                  <strong>Pending Verification</strong>
                </div>
                <span className="hr-bgv-head-tag">8 awaiting</span>
              </div>
              <div className="hr-bgv-tabs">
                <button type="button" className="active">All</button>
                <button type="button">Pending</button>
                <button type="button">In Review</button>
                <button type="button">Flagged</button>
              </div>
              <div className="hr-bgv-candidate-list">
                {candidates.map(([name, role, docs, progress, status, state]) => (
                  <button type="button" className={`hr-bgv-candidate-item ${state}`} key={name}>
                    <div className="hr-bgv-candidate-avatar">{name.charAt(0)}</div>
                    <div>
                      <div className="hr-bgv-candidate-row">
                        <strong>{name}</strong>
                        <span className={`hr-bgv-status ${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</span>
                      </div>
                      <p>{role}</p>
                      <small>{docs}</small>
                      <em>{progress}</em>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <section className="hr-bgv-main-panel">
              <article className="hr-panel-card hr-bgv-top-card">
                <div className="hr-bgv-top-meta">
                  <div className="hr-bgv-candidate-avatar large">A</div>
                  <div>
                    <div className="hr-bgv-candidate-row">
                      <strong>Aditya Sharma</strong>
                      <span className="hr-bgv-status in-review">In Review</span>
                    </div>
                    <p>Senior Product Designer</p>
                    <div className="hr-bgv-meta-line">
                      <span>Submitted Apr 18, 2025</span>
                      <span>Assigned to You</span>
                    </div>
                  </div>
                </div>
                <div className="hr-bgv-doc-tabs">
                  <button type="button" className="active">Aadhar Card</button>
                  <button type="button">PAN Card</button>
                  <button type="button">Degree</button>
                </div>
              </article>

              <div className="hr-bgv-content-grid">
                <div className="hr-bgv-document-area">
                  <article className="hr-panel-card hr-bgv-doc-card">
                    <div className="hr-candidate-section-head">
                      <div>
                        <strong>Aadhar Card</strong>
                        <p>Identity Proof</p>
                      </div>
                      <div className="hr-bgv-doc-actions">
                        <button type="button">Zoom In</button>
                        <button type="button">Rotate</button>
                        <button type="button">Download</button>
                      </div>
                    </div>
                    <div className="hr-bgv-document-preview">
                      <div className="hr-bgv-document-image">ID Preview</div>
                    </div>
                  </article>

                  <article className="hr-panel-card hr-bgv-extract-card">
                    <div className="hr-candidate-section-head">
                      <div>
                        <strong>Auto-Extracted Data</strong>
                        <p>OCR Completed</p>
                      </div>
                    </div>
                    <div className="hr-bgv-data-grid">
                      <div><span>Full Name</span><strong>Aditya Sharma</strong><small>Matches profile</small></div>
                      <div><span>Date of Birth</span><strong>15 / 06 / 1993</strong><small>Matches profile</small></div>
                      <div><span>Aadhar UID</span><strong>XXXX XXXX 4821</strong><small>Verify manually</small></div>
                    </div>
                  </article>

                  <article className="hr-panel-card hr-bgv-action-card">
                    <div className="hr-candidate-section-head">
                      <div>
                        <strong>Verification Action</strong>
                        <p>Document: Aadhar Card</p>
                      </div>
                    </div>
                    <div className="hr-bgv-action-buttons">
                      <button type="button" className="approve">Approve Verification</button>
                      <button type="button" className="reject">Reject / Re-upload</button>
                      <button type="button" className="flag">Flag for Review</button>
                    </div>
                  </article>
                </div>

                <aside className="hr-bgv-checklist-panel">
                  <article className="hr-panel-card hr-bgv-checklist-card">
                    <div className="hr-candidate-section-head">
                      <div>
                        <strong>Verification Checklist</strong>
                      </div>
                    </div>
                    <div className="hr-bgv-checklist">
                      {checklist.map(([title, note, tone]) => (
                        <div className={`hr-bgv-check-item ${tone}`} key={title}>
                          <strong>{title}</strong>
                          <span>{note}</span>
                        </div>
                      ))}
                    </div>
                    <div className="hr-bgv-check-progress">
                      <span>Checks passed</span>
                      <strong>5 / 8</strong>
                    </div>
                  </article>

                  <article className="hr-panel-card hr-bgv-all-docs-card">
                    <div className="hr-candidate-section-head">
                      <div>
                        <strong>All Documents</strong>
                      </div>
                    </div>
                    <div className="hr-bgv-doc-list">
                      <button type="button" className="active">Aadhar Card</button>
                      <button type="button">PAN Card</button>
                      <button type="button">Degree</button>
                    </div>
                  </article>
                </aside>
              </div>
            </section>
          </section>
        </main>
      </div>
    </div>
  )
}

function _hrOnboardingPage() {
  const navSections = hrSidebarNavSections
  const steps = [
    ['Reporting & Team', 'done'],
    ['Role & Designation', 'done'],
    ['System Setup', 'active'],
    ['Notify Employee', 'upcoming'],
  ]
  const summary = [
    ['Designation', 'Senior Product Designer'],
    ['Department', 'Product & Design'],
    ['Team', 'Design Systems'],
    ['Reports To', 'Rahul Kapoor'],
    ['Project', 'Project Nova'],
    ['Location', 'Bangalore HQ - Hybrid'],
  ]
  const provisioning = [
    ['Create Email Account', 'aliya.sharma@company.com', 'Will generate'],
    ['Grant Slack Access', '#design-team, #general', 'Added to'],
  ]

  return (
    <div className="employee-page hr-dashboard-page hr-onboarding-page">
      <div className="hr-dashboard-shell">
        <aside className="hr-dashboard-sidebar">
          <div className="hr-dashboard-brand">
            <div className="hr-dashboard-brand-mark">C</div>
            <strong>Candidate Portal</strong>
          </div>
          <nav className="hr-dashboard-nav" aria-label="HR dashboard navigation">
            {navSections.map(([title, links]) => (
              <div className="hr-dashboard-nav-section" key={title}>
                <span>{title}</span>
                {links.map(([label, icon, targetView]) => (
                  <button type="button" key={label} className={`hr-dashboard-nav-item ${label === 'Onboarding' ? 'active' : ''}`} onClick={() => _setView(targetView)}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{_hrDashboardIcon(icon)}</svg>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="hr-dashboard-profile">
            <div className="hr-dashboard-profile-avatar">{userInitial}</div>
            <div>
              <strong>HR Manager</strong>
              <span>Admin</span>
            </div>
            <button type="button" className="hr-dashboard-profile-menu" aria-label="Profile options">...</button>
          </div>
          <button type="button" className="hr-dashboard-logout-btn" onClick={v}>Logout</button>
        </aside>

        <main className="hr-dashboard-main">
          <header className="hr-dashboard-topbar">
            <div className="hr-onboarding-navbar-left">
              <div className="hr-onboarding-navbar-title">
                <span className="hr-onboarding-navbar-icon">ðŸ‘¥</span>
                <strong>Employee Assignment</strong>
              </div>
              <span className="hr-onboarding-header-pill">Final Step</span>
              <span className="hr-onboarding-header-pill success">BGV Cleared</span>
            </div>
            <div className="hr-dashboard-topbar-actions">
              <button type="button" className="hr-candidates-table-btn">Activity Log</button>
              <button type="button" className="hr-dashboard-alert-btn" aria-label="Notifications">
                <span className="hr-dashboard-alert-dot"></span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5a3 3 0 0 0-3 3v1.2c0 .6-.2 1.2-.5 1.7L5.6 12h8.8l-.9-1.6a3.4 3.4 0 0 1-.5-1.7V7.5a3 3 0 0 0-3-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.6 14a1.6 1.6 0 0 0 2.8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div className="hr-dashboard-user-chip">
                <div className="hr-dashboard-user-avatar">{userInitial}</div>
                <div>
                  <strong>HR Manager</strong>
                  <span>Admin</span>
                </div>
                <span className="hr-dashboard-user-caret" aria-hidden="true">âŒ„</span>
              </div>
            </div>
          </header>

          <section className="hr-dashboard-head hr-onboarding-head">
            <div>
              <span>Finalize Employee Assignment</span>
              <h1>Finalize Employee Assignment</h1>
              <p>Complete the setup for <strong>Aditya Sharma</strong> â€” Senior Product Designer</p>
            </div>
          </section>

          <section className="hr-onboarding-steps">
            {steps.map(([label, state], index) => (
              <div className={`hr-onboarding-step ${state}`} key={label}>
                <div className="hr-onboarding-step-dot">{state === 'done' ? 'âœ“' : index + 1}</div>
                {index < steps.length - 1 ? <span className={`hr-onboarding-step-line ${state}`}></span> : null}
                <span>{label}</span>
              </div>
            ))}
          </section>

          <section className="hr-onboarding-layout">
            <div className="hr-onboarding-main">
              <article className="hr-panel-card hr-assignment-card">
                <div className="hr-assignment-card-head">
                  <div>
                    <strong>Reporting & Team</strong>
                    <p>Define the employee's team structure and reporting chain</p>
                  </div>
                  <span className="hr-assignment-status done">Completed</span>
                </div>
                <div className="hr-assignment-form-grid">
                  <label className="hr-assignment-field">
                    <span>Assign Manager <b>*</b></span>
                    <button type="button" className="hr-assignment-select"><i className="manager"></i> Rahul Kapoor <em>âŒ„</em></button>
                    <small><i className="green"></i> Design Lead Â· Product Team</small>
                  </label>
                  <label className="hr-assignment-field">
                    <span>Select Team <b>*</b></span>
                    <button type="button" className="hr-assignment-select"><i className="team"></i> Design Systems <em>âŒ„</em></button>
                    <small><i className="blue"></i> 12 members</small>
                  </label>
                  <label className="hr-assignment-field">
                    <span>Select Project <b>*</b></span>
                    <button type="button" className="hr-assignment-select"><i className="project"></i> Project Nova <em>âŒ„</em></button>
                    <small><i className="amber"></i> Active Â· Q2 2025</small>
                  </label>
                </div>
              </article>

              <article className="hr-panel-card hr-assignment-card">
                <div className="hr-assignment-card-head">
                  <div>
                    <strong>Role & Designation</strong>
                    <p>Set official title, department, and work location</p>
                  </div>
                  <span className="hr-assignment-status done">Completed</span>
                </div>
                <div className="hr-assignment-form-grid">
                  <label className="hr-assignment-field">
                    <span>Designation <b>*</b></span>
                    <button type="button" className="hr-assignment-select"><i className="role"></i> Senior Product Designer <em>âŒ„</em></button>
                    <small>Level: L4 Â· Individual Contributor</small>
                  </label>
                  <label className="hr-assignment-field">
                    <span>Department <b>*</b></span>
                    <button type="button" className="hr-assignment-select"><i className="department"></i> Product & Design <em>âŒ„</em></button>
                    <small>Head: Meera Patil</small>
                  </label>
                  <label className="hr-assignment-field">
                    <span>Work Location <b>*</b></span>
                    <button type="button" className="hr-assignment-select"><i className="location"></i> Bangalore HQ <em>âŒ„</em></button>
                    <small><i className="blue"></i> Hybrid Â· 3 days on-site</small>
                  </label>
                </div>
              </article>

              <article className="hr-panel-card hr-assignment-card hr-assignment-card-active">
                <div className="hr-assignment-card-head">
                  <div>
                    <strong>System Setup</strong>
                    <p>Generate credentials and provision access for the new employee</p>
                  </div>
                  <span className="hr-assignment-status active">Current Step</span>
                </div>

                <div className="hr-system-card">
                  <div className="hr-system-card-head">
                    <strong>Employee ID Generation</strong>
                  </div>
                  <div className="hr-system-id-row">
                    <div className="hr-system-id-box"># EMP-2025-0847</div>
                    <span className="hr-system-tag">Generated</span>
                    <button type="button" className="hr-system-btn primary">Regenerate ID</button>
                    <button type="button" className="hr-system-btn">Copy</button>
                  </div>
                  <small>Auto-generated based on department code, joining year, and sequence number.</small>
                </div>

                <div className="hr-system-provision-grid">
                  {provisioning.map(([title, value, note]) => (
                    <div className="hr-system-provision-card" key={title}>
                      <div className="hr-system-provision-check">âœ“</div>
                      <strong>{title}</strong>
                      <span>{note}</span>
                      <p>{value}</p>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <aside className="hr-onboarding-sidebar-panel">
              <article className="hr-panel-card hr-onboarding-summary">
                <div className="hr-assignment-card-head">
                  <div>
                    <strong>Assignment Summary</strong>
                  </div>
                </div>
                <div className="hr-onboarding-summary-list">
                  {summary.map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </article>

              <article className="hr-panel-card hr-onboarding-ready">
                <div className="hr-onboarding-ready-badge">âœ“</div>
                <div>
                  <strong>Ready to complete onboarding</strong>
                  <p>The candidate details are filled</p>
                </div>
                <button type="button" className="hr-system-btn">Save Draft</button>
                <button type="button" className="hr-system-btn">Preview Email</button>
                <button type="button" className="hr-primary-action-btn hr-complete-btn">Complete Onboarding & Notify Employee</button>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetsPage() {
  const statCards = [
    ['Total Assets', '4', 'Assigned to you', 'blue', 'L'],
    ['Pending Requests', '1', 'Awaiting review', 'amber', 'R'],
    ['Maintenance', '0', 'No active tickets', 'red', 'M'],
    ['Returned', '12', 'History records', 'slate', 'H'],
  ]
  const assignedAssets = [
    ['MacBook Pro 16"', 'Apple laptop', 'AST-2023-089', '12 Jan 2023', 'Active'],
    ['Dell UltraSharp 27"', 'External monitor', 'MON-2023-142', '15 Mar 2023', 'Active'],
  ]
  const requests = [
    ['REQ-0921', 'Monitor Stand', 'Ergonomic requirement', '24 Oct 2023', 'Pending'],
    ['REQ-0845', 'Magic Mouse', 'Replacement request', '12 Sep 2023', 'Approved'],
    ['REQ-0712', 'Headphones', 'New request', '05 Aug 2023', 'Resolved'],
  ]
  return (
    <div className="employee-page assets-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-assets" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar">
            <div>
              <h1>My Assets</h1>
              <p>View and manage assets assigned to you</p>
            </div>
            <div className="assets-topbar-tools">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-avatar" aria-label="Profile">{userInitial}</button>
            </div>
          </header>

          <section className="assets-metrics-grid">
            {statCards.map(([label, value, note, tone, icon]) => (
              <article className={`assets-metric-card metric-${tone}`} key={label}>
                <div className="assets-metric-copy">
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{note}</small>
                </div>
                <div className="assets-metric-icon">{icon}</div>
              </article>
            ))}
          </section>

          <section className="assets-card-heading assets-inline-heading">
            <div>
              <h2>Assigned Assets</h2>
            </div>
            <button type="button" className="assets-inline-link" onClick={() => _setView('employee-assets-all')}>View All</button>
          </section>

          <section className="assets-assigned-grid">
            {assignedAssets.map(([name, type, assetId, assignedDate, status]) => (
              <article className="assets-panel-card assets-device-card" key={assetId}>
                <div className="assets-device-head">
                  <div className="assets-device-cell">
                    <div className="assets-device-icon">{name[0]}</div>
                    <div>
                      <strong>{name}</strong>
                      <span className="assets-device-type">{type}</span>
                    </div>
                  </div>
                  <span className="assets-device-menu">...</span>
                </div>
                <div className="assets-device-meta">
                  <div><span>Asset ID</span><strong>{assetId}</strong></div>
                  <div><span>Assigned Date</span><strong>{assignedDate}</strong></div>
                </div>
                <div className="assets-device-actions">
                  <span className="assets-status-pill status-available">{status}</span>
                  <div className="assets-action-row">
                    <button type="button" className="assets-secondary-btn" onClick={() => _setView('employee-asset-details')}>View Details</button>
                    <button type="button" className="assets-primary-btn">Raise Issue</button>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <section className="assets-table-card assets-requests-card">
            <div className="assets-card-heading">
              <div>
                <h2>Recent Requests</h2>
              </div>
              <button type="button" className="assets-filter-btn">Filter</button>
            </div>
            <div className="assets-table-wrap">
              <table className="assets-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Asset Type</th>
                    <th>Reason</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map(([id, type, reason, date, status]) => (
                    <tr key={id}>
                      <td>{id}</td>
                      <td>{type}</td>
                      <td>{reason}</td>
                      <td>{date}</td>
                      <td>
                        <span className={`assets-status-pill status-${status.toLowerCase()}`}>{status}</span>
                      </td>
                      <td>
                        <button type="button" className="assets-inline-link">Details</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeDashboardPage() {
  const overviewCards = [
    ['Working Days', '21', '/ 22', 'blue', 'W'],
    ['WFH Days', '04', '/ 05', 'slate', 'H'],
    ['Absent Days', '01', '/ 02', 'red', 'A'],
  ]
  const leaveCards = [
    ['Annual', '8', '/4 used'],
    ['Sick', '5', '/1 used'],
    ['Casual', '3', '/0 used'],
    ['Comp Off', '2', '/0 used'],
  ]
  const performanceItems = [
    ['Core Responsibilities', '95%', 'blue'],
    ['Project Delivery', '92%', 'green'],
    ['Team Collaboration', '88%', 'amber'],
  ]
  const scheduleItems = [
    ['10:00 AM - 11:30 AM', 'Design Sync', 'Room B2', 'blue'],
    ['02:30 PM - 03:30 PM', 'All Hands Meeting', 'Virtual (Zoom)', 'green'],
  ]
  const trainingItems = [
    ['Data Security & Compliance', 'Mandatory - Due Apr 30', '70%'],
    ['Leadership Essentials', 'Optional', '30%'],
    ['Annual Code of Conduct', 'Mandatory - Due May 15', '0%'],
  ]
  const announcementItems = [
    ['Q2 Townhall Scheduled', 'Join us next Friday for the quarterly business review and updates', 'blue'],
    ['New Health Benefits', 'Check out the updated wellness program available in the portal', 'green'],
    ['Office Maintenance', 'Elevator B will be under maintenance this weekend.', 'amber'],
  ]
  const assetItems = [
    ['MacBook Pro 14"', 'Active'],
    ['iPhone 15 Pro', 'Active'],
    ['Access Card', 'Active'],
  ]

  return (
    <div className="employee-page assets-page employee-dashboard-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-dashboard" setView={_setView} />
        <main className="employee-main assets-main employee-dashboard-main">
          <header className="employee-dashboard-topbar">
            <div>
              <span className="employee-dashboard-eyebrow">Employee Dashboard</span>
              <h1>Welcome back, {displayName} <span aria-hidden="true">👋</span></h1>
              <p>Here&apos;s what&apos;s happening today.</p>
            </div>
            <div className="employee-dashboard-actions">
              <button type="button" className="employee-dashboard-primary" onClick={() => _applyEmployeeMockAction('mark-attendance')}>Mark Attendance</button>
              <button type="button" className="employee-dashboard-secondary" onClick={() => _setView('employee-apply-leave')}>Apply Leave</button>
              <button type="button" className="employee-dashboard-secondary" onClick={() => _setView('employee-payroll-portal')}>Payslip</button>
              <button type="button" className="employee-dashboard-secondary">EXIT/ OFFBOARD</button>
            </div>
          </header>

          <section className="employee-dashboard-overview">
            {overviewCards.map(([label, value, total, tone, icon]) => (
              <article key={label} className={`employee-dashboard-card employee-dashboard-stat ${tone}`}>
                <div>
                  <span>{label}</span>
                  <strong>{value} <small>{total}</small></strong>
                </div>
                <i>{icon}</i>
              </article>
            ))}
          </section>

          <section className="employee-dashboard-grid">
            <article className="employee-dashboard-card">
              <div className="employee-dashboard-card-head">
                <strong>Leave Balance</strong>
              </div>
              <div className="employee-dashboard-balance-grid">
                {leaveCards.map(([label, value, note]) => (
                  <div key={label} className="employee-dashboard-balance-item">
                    <span>{label}</span>
                    <strong>{value}</strong>
                    <small>{note}</small>
                  </div>
                ))}
              </div>
            </article>

            <article className="employee-dashboard-card">
              <div className="employee-dashboard-card-head">
                <strong>Performance</strong>
                <span className="employee-dashboard-chip">Appraisal In Progress</span>
              </div>
              <div className="employee-dashboard-progress-list">
                {performanceItems.map(([label, value, tone]) => (
                  <div key={label}>
                    <div className="employee-dashboard-progress-head">
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                    <div className="employee-dashboard-progress-track">
                      <div className={tone} style={{ width: value }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="employee-dashboard-card">
              <div className="employee-dashboard-card-head">
                <strong>Schedule</strong>
                <button type="button" className="employee-dashboard-link" onClick={() => _setView('employee-calendar')}>Calendar</button>
              </div>
              <div className="employee-dashboard-schedule-list">
                {scheduleItems.map(([time, title, place, tone]) => (
                  <div key={title} className="employee-dashboard-schedule-item">
                    <i className={tone}></i>
                    <div>
                      <span>{time}</span>
                      <strong>{title}</strong>
                      <small>{place}</small>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="employee-dashboard-card employee-dashboard-training">
              <div className="employee-dashboard-card-head">
                <strong>Training & Learning</strong>
                <button type="button" className="employee-dashboard-link">View Catalog</button>
              </div>
              <div className="employee-dashboard-training-list">
                {trainingItems.map(([title, note, progress]) => (
                  <div key={title} className="employee-dashboard-training-item">
                    <div className="employee-dashboard-training-icon">{title.charAt(0)}</div>
                    <div>
                      <strong>{title}</strong>
                      <small>{note}</small>
                    </div>
                    <div className="employee-dashboard-training-progress">
                      <span>Progress {progress}</span>
                      <div className="employee-dashboard-progress-track">
                        <div className="blue" style={{ width: progress }}></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="employee-dashboard-card">
              <div className="employee-dashboard-card-head">
                <strong>Announcements</strong>
                <span className="employee-dashboard-dot-chip">5 new</span>
              </div>
              <div className="employee-dashboard-announcements">
                {announcementItems.map(([title, note, tone]) => (
                  <div key={title} className="employee-dashboard-announcement-item">
                    <i className={tone}></i>
                    <div>
                      <strong>{title}</strong>
                      <small>{note}</small>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="employee-dashboard-card">
              <div className="employee-dashboard-card-head">
                <strong>My Assets</strong>
                <button type="button" className="employee-dashboard-link" onClick={() => _setView('employee-assets')}>View all</button>
              </div>
              <div className="employee-dashboard-assets-list">
                {assetItems.map(([name, status]) => (
                  <div key={name} className="employee-dashboard-asset-item">
                    <span>{name}</span>
                    <em>{status}</em>
                  </div>
                ))}
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeTrainingPage(setView) {
  const data = employeeTrainingData
  const [activeTrainingView, setActiveTrainingView] = l.useState('employee-portal')
  const [activeLearningTab, setActiveLearningTab] = l.useState('In Progress')
  const [activeTrainingAnnouncementView, setActiveTrainingAnnouncementView] = l.useState('all')
  const [selectedCertificate, setSelectedCertificate] = l.useState(null)
  const [selectedCourseDetails, setSelectedCourseDetails] = l.useState(null)
  const [showTicketModal, setShowTicketModal] = l.useState(false)
  const isGoalModalOpen = activeTrainingView === 'goals'
  const initials = data.user.name.split(' ').map((name) => name.charAt(0)).join('').slice(0, 2)
  const myLearning = data.myLearning
  const completedLearning = myLearning.completed
  const favoriteLearning = myLearning.favorites
  const overdueLearning = myLearning.overdue
  const learningPaths = data.learningPaths
  const certificates = data.certificates
  const savedCourses = data.savedCourses
  const courseCatalog = data.courseCatalog
  const learningHistory = data.learningHistory
  const skills = data.skills
  const assessments = data.assessments
  const helpSupport = data.helpSupport
  const supportTickets = data.supportTickets
  const faqs = data.faqs
  const trainingAnnouncements = data.announcements ?? {}
  const isCompletedLearning = activeLearningTab === 'Completed'
  const isFavoriteLearning = activeLearningTab === 'Favorites'
  const isOverdueLearning = activeLearningTab === 'Overdue'
  const activeLearningData = isCompletedLearning
    ? completedLearning
    : isFavoriteLearning
      ? favoriteLearning
      : isOverdueLearning
        ? overdueLearning
        : myLearning
  const activeLearningCourses = activeLearningData.courses ?? myLearning.courses
  const handleTrainingNav = (item) => {
    const supportedViews = ['dashboard', 'my-learning', 'course-catalog', 'learning-paths', 'certificates', 'history', 'saved', 'skills', 'assessments', 'goals', 'help', 'support-tickets', 'faqs', 'announcements']
    if (supportedViews.includes(item.id)) {
      if (item.id === 'announcements') setActiveTrainingAnnouncementView('all')
      setActiveTrainingView(item.id)
    }
  }
  const announcementStats = trainingAnnouncements.stats ?? ANNOUNCEMENT_STATS
  const announcementItems = trainingAnnouncements.items ?? []
  const announcementTabs = trainingAnnouncements.tabs ?? ANNOUNCEMENT_TABS.map((tab) => tab.label)
  const announcementActivity = trainingAnnouncements.activity ?? []
  const announcementTopPerformers = trainingAnnouncements.topPerformers ?? []
  const trainingAnnouncementPages = trainingAnnouncements.pages ?? {}
  const currentTrainingAnnouncementPage = activeTrainingAnnouncementView === 'all'
    ? trainingAnnouncements
    : trainingAnnouncementPages[activeTrainingAnnouncementView] ?? trainingAnnouncements
  const currentTrainingAnnouncementItems = currentTrainingAnnouncementPage.items ?? announcementItems
  const currentTrainingAnnouncementInsights = currentTrainingAnnouncementPage.insights ?? []
  const trainingAnnouncementNav = [
    ['all', 'All Announcements'],
    ['active', 'Active'],
    ['scheduled', 'Scheduled'],
    ['expired', 'Expired'],
  ]
  const employeePortalStats = [
    ['Assigned Courses', '6', 'blue'],
    ['In Progress', '3', 'amber'],
    ['Completed', '8', 'green'],
    ['Overdue', '1', 'red'],
  ]
  const employeePortalCourses = [
    {
      title: 'Data Security Basics 2024',
      status: 'IN PROGRESS',
      statusTone: 'blue',
      meta: ['Due: Oct 15', '45 mins left'],
      progress: 60,
      action: 'Continue',
      tone: 'blue',
    },
    {
      title: 'Diversity & Inclusion Training',
      status: 'OVERDUE',
      statusTone: 'red',
      meta: ['Was due: Oct 1', '2 hrs'],
      progress: 0,
      action: 'Start',
      tone: 'red',
      danger: true,
    },
    {
      title: 'Advanced Negotiation Skills',
      status: 'NOT STARTED',
      statusTone: 'green',
      meta: ['Due: Nov 5', '3 hrs'],
      progress: 0,
      action: 'Start',
      tone: 'green',
    },
  ]
  const employeePortalContent = (
    <div className="employee-training-dashboard">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-training" setView={setView} />
        <main className="employee-main employee-training-main">
          <header className="employee-training-topbar">
            <div className="employee-training-portal">
              <span>Portal:</span>
              <button type="button" onClick={() => setActiveTrainingView('dashboard')}>Employee Portal</button>
            </div>
            <label className="employee-training-search">
              <span aria-hidden="true"></span>
              <input type="search" placeholder="Search courses..." aria-label="Search courses" />
            </label>
            <button type="button" className="employee-training-bell" aria-label="Notifications"><span>6</span></button>
            <button type="button" className="employee-training-user" onClick={() => setView('employee-profile')}>
              <div>
                <strong>{data.user.name}</strong>
                <small>Employee</small>
              </div>
              <span>{userInitial}</span>
            </button>
          </header>

          <section className="employee-training-hero">
            <h1>Welcome back, {data.user.name}</h1>
            <p>Keep learning and growing every day.</p>
          </section>

          <section className="employee-training-stats">
            {employeePortalStats.map(([label, value, tone]) => (
              <article key={label} className="employee-training-stat-card">
                <span className={`employee-training-stat-icon ${tone}`}></span>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                </div>
              </article>
            ))}
          </section>

          <section className="employee-training-layout">
            <div>
              <article className="employee-training-card">
                <div className="employee-training-card-head">
                  <div>
                    <h2>My Learning</h2>
                    <button type="button" onClick={() => setActiveTrainingView('my-learning')}>Assigned (6)</button>
                  </div>
                  <button type="button" onClick={() => setActiveTrainingView('my-learning')}>View All</button>
                </div>
                <div className="employee-training-course-list">
                  {employeePortalCourses.map((course) => (
                    <div key={course.title} className="employee-training-course-row">
                      <span className={`employee-training-course-icon ${course.tone}`}></span>
                      <div>
                        <div className="employee-training-course-title">
                          <strong>{course.title}</strong>
                          <em className={course.statusTone}>{course.status}</em>
                        </div>
                        <div className="employee-training-course-meta">
                          {course.meta.map((item) => <span key={item} className={course.danger && item.startsWith('Was') ? 'danger' : ''}>{item}</span>)}
                        </div>
                      </div>
                      <div className="employee-training-progress-cell">
                        <div><span>Progress</span><strong>{course.progress}%</strong></div>
                        <div className="employee-training-progress"><i style={{ width: `${course.progress}%` }}></i></div>
                      </div>
                      <button type="button" className={course.action === 'Continue' ? 'primary' : ''}>{course.action}</button>
                    </div>
                  ))}
                </div>
              </article>

              <section className="employee-training-cta-panel">
                <span></span>
                <div>
                  <strong>Ready to learn something new?</strong>
                  <p>Explore our extensive catalog of courses designed to boost your skills and advance your career.</p>
                </div>
                <button type="button" onClick={() => setActiveTrainingView('dashboard')}>Browse Catalog</button>
              </section>
            </div>

            <aside className="employee-training-side">
              <article className="employee-training-card">
                <h2>Learning Streak</h2>
                <p>You're on a roll! Keep it up.</p>
                <div className="employee-training-streak-row">
                  <strong>5<span>DAYS</span></strong>
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                    <span key={`${day}-${index}`} className={index < 5 ? `active ${index === 4 ? 'today' : ''}` : ''}><small>{day}</small></span>
                  ))}
                </div>
              </article>

              <article className="employee-training-card">
                <h2>Upcoming Deadlines</h2>
                <div className="employee-training-deadline-row">
                  <span className="red"><small>OCT</small><strong>01</strong></span>
                  <div><strong>Diversity & Inclusion</strong><small>Overdue by 3 days</small></div>
                </div>
                <div className="employee-training-deadline-row">
                  <span className="amber"><small>OCT</small><strong>15</strong></span>
                  <div><strong>Data Security Basics</strong><small>Mandatory Compliance</small></div>
                </div>
              </article>

              <article className="employee-training-card employee-training-quick-card">
                <h2>Quick Links</h2>
                <div>
                  <button type="button" onClick={() => setActiveTrainingView('dashboard')}>Course Catalog</button>
                  <button type="button" onClick={() => setActiveTrainingView('my-learning')}>My Certificates</button>
                  <button type="button">FAQ</button>
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )

  const dashboardContent = (
    <>
      <section className="training-json-hero">
        <h1>{data.hero.title}</h1>
        <p>{data.hero.subtitle}</p>
      </section>

      <section className="training-json-stats">
        {data.stats.map((stat) => (
          <article key={stat.label}>
            <span className={stat.tone}></span>
            <div>
              <small>{stat.label}</small>
              <strong>{stat.value}</strong>
            </div>
          </article>
        ))}
      </section>

      <section className="training-json-layout">
        <div className="training-json-content">
          <article className="training-json-card training-json-continue">
            <div className="training-json-card-head">
              <h2>{data.continueLearning.title}</h2>
              <button type="button">{data.continueLearning.link}</button>
            </div>
            <div className="training-json-course-list">
              {data.continueLearning.courses.map((course) => (
                <div key={course.title} className="training-json-course-row">
                  <span className={`training-json-thumb ${course.visual}`}></span>
                  <div className="training-json-course-copy">
                    <strong>{course.title}</strong>
                    <small>{course.module}</small>
                  </div>
                  <em className={course.statusTone}>{course.status}</em>
                  <div className="training-json-progress"><i style={{ width: `${course.progress}%` }}></i></div>
                  <strong className="training-json-percent">{course.progress}%</strong>
                  <button type="button" className={course.action === 'Continue' ? 'primary' : ''}>{course.action}</button>
                </div>
              ))}
            </div>
          </article>

          <section className="training-json-recommended-head">
            <h2>{data.recommended.title}</h2>
            <div>
              <button type="button" aria-label="Previous recommended course"></button>
              <button type="button" aria-label="Next recommended course"></button>
            </div>
          </section>

          <section className="training-json-recommended">
            {data.recommended.courses.map((course) => (
              <article key={course.title} className="training-json-reco-card">
                <div className={`training-json-reco-art ${course.visual}`}>
                  <span>{course.category}</span>
                </div>
                <div className="training-json-reco-body">
                  <strong>{course.title}</strong>
                  <p>{course.description}</p>
                  <div>
                    <span>{course.duration}</span>
                    <span>{course.level}</span>
                    <span>{course.rating}</span>
                  </div>
                  <button type="button">Start Course</button>
                </div>
              </article>
            ))}
          </section>
        </div>

        <aside className="training-json-side">
          <article className="training-json-card training-json-streak">
            <div className="training-json-side-head">
              <h2>Learning Streak</h2>
              <i aria-hidden="true"></i>
            </div>
            <div className="training-json-streak-days">
              <strong>{data.streak.days}<span>days</span></strong>
              <p>{data.streak.caption}</p>
              <div>
                {data.streak.week.map((day) => (
                  <span key={day.label} className={day.active ? 'active' : ''}>
                    <i></i>
                    <small>{day.label}</small>
                  </span>
                ))}
              </div>
            </div>
          </article>

          <article className="training-json-card training-json-deadlines">
            <h2>Upcoming Deadlines</h2>
            {data.deadlines.map((deadline) => (
              <div key={deadline.title} className="training-json-deadline-row">
                <span className={deadline.tone}>
                  <small>{deadline.month}</small>
                  <strong>{deadline.day}</strong>
                </span>
                <div>
                  <strong>{deadline.title}</strong>
                  <em className={deadline.tone}>{deadline.status}</em>
                  <small>{deadline.note}</small>
                </div>
              </div>
            ))}
          </article>

          <article className="training-json-card training-json-quick">
            <h2>Quick Links</h2>
            <div>
              {data.quickLinks.map((link) => <button key={link.label} type="button">{link.label}</button>)}
            </div>
          </article>
        </aside>
      </section>
    </>
  )

  const learningPathsContent = learningPaths ? (
    <section className="training-json-detail-page training-json-paths-page">
      <header className="training-json-detail-title">
        <h1>{learningPaths.title}</h1>
        <p>{learningPaths.subtitle}</p>
      </header>

      <div className="training-json-detail-toolbar">
        <label>
          <span aria-hidden="true"></span>
          <input type="search" placeholder={learningPaths.searchPlaceholder} aria-label="Search learning paths" />
        </label>
        <button type="button" className="training-json-filter-pill">Filters</button>
        <div className="training-json-toolbar-spacer"></div>
        <span>Level</span>
        <button type="button" className="training-json-filter-pill">{learningPaths.levelLabel}</button>
      </div>

      <div className="training-json-section-head">
        <h2>{learningPaths.enrolledTitle} <span>{learningPaths.enrolledBadge}</span></h2>
        <button type="button">{learningPaths.progressLink}</button>
      </div>

      <section className="training-json-path-grid">
        {learningPaths.enrolled.map((path) => (
          <article key={path.title} className="training-json-path-card">
            <div className={`training-json-path-art ${path.visual}`}>
              <em>{path.status}</em>
            </div>
            <div className="training-json-path-body">
              <strong>{path.title}</strong>
              <p>{path.description}</p>
              <div className="training-json-path-progress">
                <span>Progress</span>
                <strong>{path.progress}%</strong>
                <i><b style={{ width: `${path.progress}%` }}></b></i>
              </div>
              <div className="training-json-path-meta">
                <span>{path.courses}</span>
                <span>{path.duration}</span>
                <span>{path.level}</span>
              </div>
              <button type="button">Continue Path {'>'}</button>
            </div>
          </article>
        ))}
      </section>

      <h2 className="training-json-list-title">{learningPaths.allTitle}</h2>
      <section className="training-json-path-list">
        {learningPaths.paths.map((path) => (
          <article key={path.title} className="training-json-path-row">
            <span className={`training-json-row-art ${path.tone}`}></span>
            <div>
              <strong>{path.title}</strong>
              <em>{path.status}</em>
              <p>{path.description}</p>
            </div>
            <small>Duration & Scale<br /><b>{path.duration}</b></small>
            <small>Progress<br /><b>{path.progress}%</b></small>
            <button type="button">View Details</button>
          </article>
        ))}
      </section>

      <div className="training-json-detail-pagination">
        <span>{learningPaths.pagination.summary}</span>
        <div>
          <button type="button" aria-label="Previous page"></button>
          {learningPaths.pagination.pages.map((page) => <strong key={page} className={page === learningPaths.pagination.current ? 'active' : ''}>{page}</strong>)}
          <button type="button" aria-label="Next page"></button>
        </div>
      </div>
    </section>
  ) : null

  const certificatesContent = certificates ? (
    <section className="training-json-detail-page training-json-certificates-page">
      <header className="training-json-detail-title">
        <h1>{certificates.title}</h1>
        <p>{certificates.subtitle}</p>
      </header>

      <div className="training-json-detail-toolbar certificates">
        <label>
          <span aria-hidden="true"></span>
          <input type="search" placeholder={certificates.searchPlaceholder} aria-label="Search certificates" />
        </label>
        <button type="button">{certificates.categoryLabel}</button>
        <button type="button">{certificates.statusLabel}</button>
        <button type="button">{certificates.sortLabel}</button>
      </div>

      <section className="training-json-certificate-list">
        {certificates.items.map((certificate) => (
          <article key={certificate.id} className="training-json-certificate-row">
            <span className={`training-json-certificate-art ${certificate.visual}`}></span>
            <div>
              <strong>{certificate.title}</strong>
              <em>COMPLETED</em>
              <p><span>{certificate.duration}</span><span>{certificate.level}</span><span>{certificate.issued}</span></p>
              <small>ID: {certificate.id}</small>
            </div>
            <button type="button">Download PDF</button>
            <button type="button" className="training-json-row-menu" aria-label={`More actions for ${certificate.title}`}></button>
          </article>
        ))}
      </section>

      <div className="training-json-detail-pagination">
        <span>{certificates.pagination.summary}</span>
        <div>
          <button type="button" aria-label="Previous page"></button>
          {certificates.pagination.pages.map((page) => <strong key={page} className={page === certificates.pagination.current ? 'active' : ''}>{page}</strong>)}
          <button type="button" aria-label="Next page"></button>
        </div>
      </div>

      <h2 className="training-json-list-title">Certification Analytics</h2>
      <section className="training-json-analytics-grid">
        {certificates.analytics.map((metric) => (
          <article key={metric.label} className="training-json-analytics-card">
            <span className={metric.tone}></span>
            <div>
              <small>{metric.label}</small>
              <strong>{metric.value}</strong>
              <i><b className={metric.tone}></b></i>
              <p>{metric.note}</p>
            </div>
          </article>
        ))}
      </section>

      <article className="training-json-chart-card">
        <h2>{certificates.timeline.title}</h2>
        <div className="training-json-chart">
          {certificates.timeline.values.map((value, index) => (
            <span key={certificates.timeline.months[index]} style={{ height: `${value * 8}%` }}><small>{certificates.timeline.months[index]}</small></span>
          ))}
        </div>
      </article>
    </section>
  ) : null

  const savedCoursesContent = savedCourses ? (
    <section className="training-json-detail-page training-json-saved-page">
      <header className="training-json-detail-title">
        <h1>{savedCourses.title}</h1>
        <p>{savedCourses.subtitle}</p>
      </header>

      <div className="training-json-detail-toolbar saved">
        <label>
          <span aria-hidden="true"></span>
          <input type="search" placeholder={savedCourses.searchPlaceholder} aria-label="Search saved courses" />
        </label>
        <button type="button" className="training-json-filter-pill">Filter</button>
        <button type="button">{savedCourses.sortLabel}</button>
      </div>

      <section className="training-json-saved-grid">
        {savedCourses.items.map((course) => (
          <article key={course.title} className="training-json-saved-card">
            <div className={`training-json-saved-art ${course.visual}`}>
              {course.badge ? <em>{course.badge}</em> : null}
              <span></span>
            </div>
            <div className="training-json-saved-body">
              <div className="training-json-saved-meta">
                <span>{course.duration}</span>
                <span>{course.level}</span>
              </div>
              <strong>{course.title}</strong>
              <p>{course.description}</p>
              <div>
                <span>{course.rating} ({course.reviews})</span>
                <button type="button">Start Course</button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className="training-json-detail-pagination">
        <span>{savedCourses.pagination.summary}</span>
        <div>
          <button type="button" aria-label="Previous page"></button>
          {savedCourses.pagination.pages.map((page) => <strong key={page} className={page === savedCourses.pagination.current ? 'active' : ''}>{page}</strong>)}
          <button type="button" aria-label="Next page"></button>
        </div>
      </div>
    </section>
  ) : null

  const courseCatalogContent = courseCatalog ? (
    <section className="training-json-detail-page training-json-catalog-page">
      <header className="training-json-detail-title">
        <h1>{courseCatalog.title}</h1>
        <p>{courseCatalog.subtitle}</p>
      </header>
      <div className="training-json-detail-toolbar catalog">
        <label><span aria-hidden="true"></span><input type="search" placeholder={courseCatalog.searchPlaceholder} aria-label="Search courses" /></label>
        <button type="button" className="training-json-filter-pill">Filter</button>
        <button type="button">{courseCatalog.categoryLabel}</button>
      </div>
      <div className="training-json-section-head">
        <h2>Popular Categories</h2>
        <button type="button">View All</button>
      </div>
      <div className="training-json-category-row">
        {courseCatalog.categories.map((category) => (
          <button key={category.label} type="button" className={category.active ? 'active' : ''}>{category.label}<span>{category.count}</span></button>
        ))}
      </div>
      <div className="training-json-section-head training-json-course-head">
        <h2>All Courses</h2>
        <span>Sort by: <strong>{courseCatalog.sortLabel}</strong></span>
      </div>
      <section className="training-json-catalog-grid">
        {courseCatalog.courses.map((course) => (
          <article key={course.title} className="training-json-catalog-card">
            <div className={`training-json-saved-art ${course.visual}`}>
              {course.badge ? <em>{course.badge}</em> : null}
              <span></span>
            </div>
            <div className="training-json-catalog-body">
              <div><small>{course.category}</small><strong>{course.rating}</strong></div>
              <h3>{course.title}</h3>
              <p className="training-json-saved-meta"><span>{course.duration}</span><span>{course.level}</span></p>
              <p>{course.description}</p>
              <button type="button">Enroll Now</button>
            </div>
          </article>
        ))}
      </section>
      <div className="training-json-detail-pagination">
        <span>{courseCatalog.pagination.summary}</span>
        <div>
          <button type="button" aria-label="Previous page"></button>
          {courseCatalog.pagination.pages.map((page) => <strong key={page} className={page === courseCatalog.pagination.current ? 'active' : ''}>{page}</strong>)}
          <button type="button" aria-label="Next page"></button>
        </div>
      </div>
    </section>
  ) : null

  const learningHistoryContent = learningHistory ? (
    <section className="training-json-detail-page training-json-history-page">
      <header className="training-json-detail-title">
        <h1>{learningHistory.title}</h1>
        <p>{learningHistory.subtitle}</p>
      </header>
      <article className="training-json-history-card">
        <div className="training-json-detail-toolbar history">
          <label><span aria-hidden="true"></span><input type="search" placeholder={learningHistory.searchPlaceholder} aria-label="Search learning history" /></label>
          <button type="button">{learningHistory.dateRange}</button>
          <button type="button">{learningHistory.activityLabel}</button>
          <button type="button">{learningHistory.courseLabel}</button>
          <button type="button" className="training-json-export-btn">{learningHistory.exportLabel}</button>
        </div>
        <div className="training-json-history-table">
          <div className="training-json-table-head"><span>Activity</span><span>Course / Learning Path</span><span>Type</span><span>Date & Time</span><span>Duration</span><span>Progress</span></div>
          {learningHistory.activities.map((activity) => (
            <div key={`${activity.activity}-${activity.date}`} className="training-json-history-row">
              <span className={`training-json-status-icon ${activity.tone}`}></span>
              <strong>{activity.activity}</strong>
              <small>{activity.path}</small>
              <em className={activity.tone}>{activity.type}</em>
              <small>{activity.date}</small>
              <small>{activity.duration}</small>
              <div className="training-json-mini-progress"><i style={{ width: `${activity.progress}%` }}></i><b>{activity.progress}%</b></div>
            </div>
          ))}
        </div>
        <div className="training-json-detail-pagination">
          <span>{learningHistory.pagination.summary}</span>
          <div>{learningHistory.pagination.pages.map((page) => <strong key={page} className={page === learningHistory.pagination.current ? 'active' : ''}>{page}</strong>)}</div>
        </div>
      </article>
    </section>
  ) : null

  const skillsContent = skills ? (
    <section className="training-json-detail-page training-json-split-page training-json-skills-page">
      <div>
        <header className="training-json-detail-title">
          <h1>{skills.title}</h1>
          <p>{skills.subtitle}</p>
        </header>
        <section className="training-json-stats training-json-skill-stats">
          {skills.stats.map((stat) => (
            <article key={stat.label}><span className={stat.tone}></span><div><small>{stat.note}</small><strong>{stat.value}</strong><small>{stat.label}</small></div></article>
          ))}
        </section>
        <div className="training-json-detail-toolbar skills"><label><span aria-hidden="true"></span><input type="search" placeholder={skills.searchPlaceholder} aria-label="Search skills" /></label><button type="button">Filter</button><button type="button">{skills.sortLabel}</button></div>
        <section className="training-json-skill-table">
          <div className="training-json-table-head"><span>Skill Name</span><span>Level</span><span>Proficiency</span><span>Status</span></div>
          {skills.items.map((skill) => (
            <div key={skill.name} className="training-json-skill-row">
              <strong>{skill.name}</strong><small>{skill.level}</small>
              <div className="training-json-mini-progress"><i className={skill.tone} style={{ width: `${skill.proficiency}%` }}></i><b>{skill.proficiency}%</b></div>
              <em className={skill.tone}>{skill.status}</em><button type="button" aria-label={`Open ${skill.name}`}></button>
            </div>
          ))}
        </section>
        <div className="training-json-detail-pagination"><span>{skills.pagination.summary}</span><div>{skills.pagination.pages.map((page) => <strong key={page} className={page === skills.pagination.current ? 'active' : ''}>{page}</strong>)}</div></div>
      </div>
      <aside className="training-json-side-panel">
        <h2>Recommended Skills</h2><h3>Skills by Category <button type="button">View All</button></h3>
        {skills.recommended.map((skill) => <div key={skill.label} className="training-json-recommended-skill"><div><span>{skill.label}</span><strong>{skill.value}</strong></div><i><b style={{ width: `${skill.progress}%` }}></b></i></div>)}
      </aside>
    </section>
  ) : null

  const assessmentsContent = assessments ? (
    <section className="training-json-detail-page training-json-split-page training-json-assessments-page">
      <div>
        <header className="training-json-detail-title"><h1>{assessments.title}</h1><p>{assessments.subtitle}</p></header>
        <section className="training-json-stats training-json-skill-stats">{assessments.stats.map((stat) => <article key={stat.label}><span className={stat.tone}></span><div><small>{stat.label}</small><strong>{stat.value}</strong><small>{stat.note}</small></div></article>)}</section>
        <article className="training-json-assessment-card">
          <div className="training-json-detail-toolbar skills"><label><span aria-hidden="true"></span><input type="search" placeholder={assessments.searchPlaceholder} aria-label="Search assessments" /></label><button type="button">Filter</button><button type="button">{assessments.sortLabel}</button></div>
          <div className="training-json-assessment-table">
            <div className="training-json-table-head"><span>Assessment Title</span><span>Type</span><span>Score</span><span>Status</span><span>Date</span></div>
            {assessments.items.map((item) => <div key={item.title} className="training-json-assessment-row"><strong>{item.title}<small>{item.course}</small></strong><em>{item.type}</em><div className="training-json-mini-progress"><i className={item.tone} style={{ width: `${item.progress}%` }}></i><b>{item.score}</b></div><em className={item.status === 'Pending' ? 'orange' : 'green'}>{item.status}</em><small>{item.date}</small><button type="button" aria-label={`Open ${item.title}`}></button></div>)}
          </div>
          <div className="training-json-detail-pagination"><span>{assessments.pagination.summary}</span><div>{assessments.pagination.pages.map((page) => <strong key={page} className={page === assessments.pagination.current ? 'active' : ''}>{page}</strong>)}</div></div>
        </article>
        <div className="training-json-tip"><strong>Quick Tip</strong><p>{assessments.tip}</p></div>
      </div>
      <aside className="training-json-side-panel assessment">
        <h2>Performance Overview</h2><div className="training-json-donut big"><strong>78%</strong><span>Average Score</span></div>
        {assessments.overview.map((item) => <div key={item.label} className="training-json-overview-line"><span className={item.tone}></span><small>{item.label}</small><strong>{item.value}</strong></div>)}
        <h3>Upcoming <button type="button">View All</button></h3>
        {assessments.upcoming.map((item) => <article key={item.title} className="training-json-upcoming-card"><strong>{item.title}</strong><small>{item.date}</small><em>{item.duration}</em></article>)}
        <div className="training-json-cert-cta"><strong>Get Certified!</strong><p>Complete your fundamental path assessments to earn your Professional Data Analytics badge.</p><button type="button">Start Path Assessment</button></div>
      </aside>
    </section>
  ) : null

  const supportTicketsContent = supportTickets ? (
    <section className="training-json-detail-page training-json-tickets-page">
      <div className="training-json-ticket-main">
        <span className="training-json-breadcrumb">{supportTickets.breadcrumb}</span>
        <header className="training-json-detail-title"><h1>{supportTickets.title}</h1><p>{supportTickets.subtitle}</p></header>
        <button type="button" className="training-json-ticket-tab">{supportTickets.activeTab}</button>
        <div className="training-json-section-head"><h2>Active Tickets</h2><button type="button">{supportTickets.sortLabel}</button></div>
        <section className="training-json-ticket-list">
          {supportTickets.active.map((ticket) => (
            <article key={ticket.id} className="training-json-ticket-row">
              <span className={ticket.tone}></span><div><strong>{ticket.title}</strong><p>{ticket.description}</p></div><em className={ticket.tone}>{ticket.priority}</em><small>{ticket.id}</small><small>{ticket.date}</small><b>{ticket.status}</b><button type="button" aria-label={`Open ${ticket.title}`}></button>
            </article>
          ))}
        </section>
        <p className="training-json-ticket-summary">{supportTickets.activeSummary}</p>
        <div className="training-json-section-head resolved"><h2>Resolved Tickets</h2><button type="button">{supportTickets.sortLabel}</button></div>
        <section className="training-json-ticket-list">
          {supportTickets.resolved.map((ticket) => (
            <article key={ticket.id} className="training-json-ticket-row resolved">
              <span className={ticket.tone}></span><div><strong>{ticket.title}</strong><p>{ticket.description}</p></div><em className={ticket.tone}>{ticket.priority}</em><small>{ticket.id}</small><small>{ticket.date}</small><b>{ticket.status}</b><button type="button" aria-label={`Open ${ticket.title}`}></button>
            </article>
          ))}
        </section>
        <p className="training-json-ticket-summary">{supportTickets.resolvedSummary}</p>
      </div>
      <aside className="training-json-ticket-side">
        <article className="training-json-raise-card"><span>+</span><h2>{supportTickets.raiseCard.title}</h2><p>{supportTickets.raiseCard.description}</p><button type="button" onClick={() => setShowTicketModal(true)}>{supportTickets.raiseCard.button}</button></article>
        <article className="training-json-hours-card"><h2>{supportTickets.supportHours.title}</h2><small>{supportTickets.supportHours.label}</small><strong>{supportTickets.supportHours.hours}</strong><em>{supportTickets.supportHours.sla}</em></article>
      </aside>
    </section>
  ) : null

  const faqsContent = faqs ? (
    <section className="training-json-detail-page training-json-faq-page">
      <div>
        <span className="training-json-breadcrumb">{faqs.breadcrumb}</span>
        <header className="training-json-detail-title"><h1>{faqs.title}</h1><p>{faqs.subtitle}</p></header>
        <div className="training-json-faq-filter"><label><span aria-hidden="true"></span><input type="search" placeholder={faqs.searchPlaceholder} aria-label="Search FAQs" /></label><div>{faqs.topics.map((topic, index) => <button key={topic} type="button" className={index === 0 ? 'active' : ''}>{topic}</button>)}</div></div>
        <div className="training-json-section-head"><h2>All Frequently Asked Questions</h2><span>{faqs.countLabel}</span></div>
        <section className="training-json-faq-list">
          {faqs.items.map((item) => <article key={item.question} className={item.open ? 'open' : ''}><button type="button"><strong>{item.question}</strong><span>{item.open ? '-' : '+'}</span></button>{item.open ? <p>{item.answer}</p> : null}</article>)}
        </section>
        <div className="training-json-detail-pagination"><span></span><div>{faqs.pagination.pages.map((page) => <strong key={page} className={page === faqs.pagination.current ? 'active' : ''}>{page}</strong>)}</div></div>
      </div>
      <aside className="training-json-faq-popular"><h2>{faqs.popularTitle}</h2>{faqs.popular.map((article) => <button key={article} type="button">{article}</button>)}<a>{faqs.popularLink} +</a></aside>
    </section>
  ) : null

  const helpSupportContent = helpSupport ? (
    <section className="training-json-detail-page training-json-help-page">
      <header className="training-json-detail-title"><h1>{helpSupport.title}</h1><p>{helpSupport.subtitle}</p></header>
      <div className="training-json-help-search"><label><span aria-hidden="true"></span><input type="search" placeholder={helpSupport.searchPlaceholder} aria-label="Search help articles" /></label><button type="button">{helpSupport.browseLabel}</button></div>
      <section className="training-json-help-cards">
        {helpSupport.cards.map((card) => {
          const targetView = card.title === 'FAQs' ? 'faqs' : 'support-tickets'
          return (
            <article
              key={card.title}
              role="button"
              tabIndex={0}
              onClick={() => setActiveTrainingView(targetView)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setActiveTrainingView(targetView)
                }
              }}
            >
              <span className={card.tone}></span>
              <div><strong>{card.title}</strong><p>{card.description}</p></div>
              <button type="button" aria-label={`Open ${card.title}`} onClick={() => setActiveTrainingView(targetView)}></button>
            </article>
          )
        })}
      </section>
      <div className="training-json-section-head"><h2>{helpSupport.articlesTitle}</h2><button type="button">{helpSupport.articlesLink}</button></div>
      <section className="training-json-help-list">{helpSupport.articles.map((article) => <article key={article.title}><span className={article.tone}></span><div><strong>{article.title}</strong><em className={article.tone}>{article.category}</em><p>{article.description}</p></div><button type="button" aria-label={`Open ${article.title}`}></button></article>)}</section>
    </section>
  ) : null

  const announcementsContent = (
    <section className="training-json-detail-page training-json-announcements-page announcements-dashboard-page">
      <header className="training-json-announcement-toolbar">
        <label className="announcements-search-bar dashboard-search-bar">
          <span className="assets-search-glyph" aria-hidden="true"></span>
          <input type="text" placeholder={currentTrainingAnnouncementPage.searchPlaceholder ?? trainingAnnouncements.searchPlaceholder ?? 'Search announcements...'} />
        </label>
        <div className="announcements-topbar-actions dashboard-topbar-actions">
          <button type="button" className="assets-icon-btn dashboard-bell-btn" aria-label="Notifications">!</button>
          <button type="button" className="assets-primary-btn announcements-create-btn dashboard-create-btn" onClick={() => setActiveTrainingAnnouncementView('create')}>+ Create Announcement</button>
        </div>
      </header>
      {activeTrainingAnnouncementView === 'create' ? (
        <section className="create-announcement-form-layout">
          <div className="create-announcement-main">
            <div className="create-breadcrumb">{currentTrainingAnnouncementPage.breadcrumb ?? 'Announcements > Create Announcement'}</div>
            <header className="create-page-title">
              <button type="button" className="create-back-btn" onClick={() => setActiveTrainingAnnouncementView('all')} aria-label="Back to announcements"></button>
              <h1>{currentTrainingAnnouncementPage.title ?? 'Create Announcement'}</h1>
            </header>
            <section className="create-form-card assets-table-card">
              <h2>Basic Information</h2>
              <label className="create-field wide"><span>Announcement Title *</span><input type="text" placeholder="E.g. Q3 Company Townhall Meeting" /></label>
              <div className="create-form-grid three">
                <label className="create-field"><span>Type *</span><select><option>Select type</option></select></label>
                <label className="create-field"><span>Category *</span><select><option>Select category</option></select></label>
                <label className="create-field"><span>Priority</span><select><option>Normal</option></select></label>
              </div>
              <label className="create-field wide"><span>Tags (Optional)</span><input type="text" placeholder="Press Enter to add tags..." /></label>
            </section>
            <section className="create-form-card assets-table-card">
              <h2>Content</h2>
              <label className="create-field wide"><span>Message *</span><textarea rows="8" placeholder="Write your announcement message here..."></textarea></label>
              <div className="create-upload-box"><strong>Drag and drop files here, or click to browse</strong><small>Supported formats: PDF, DOCX, JPG, PNG</small></div>
            </section>
            <section className="create-form-card assets-table-card">
              <h2>Scheduling</h2>
              <label className="create-check"><input type="radio" defaultChecked /> Immediately</label>
              <label className="create-check"><input type="radio" /> Schedule for later</label>
              <label className="create-field"><span>Set Expiry Date</span><input type="text" defaultValue="6 May 2026, 11:59 PM" /></label>
            </section>
          </div>
          <aside className="create-announcement-side">
            <article className="assets-table-card create-side-card"><h2>Audience</h2>{(currentTrainingAnnouncementPage.audience ?? []).map((item, index) => <label className="create-check" key={item}><input type="radio" name="audience" defaultChecked={index === 0} /> {item}</label>)}</article>
            <article className="assets-table-card create-side-card"><h2>Visibility & Channels</h2>{(currentTrainingAnnouncementPage.visibility ?? []).map((item, index) => <label className="create-check" key={item}><input type="checkbox" defaultChecked={index === 0} /> {item}</label>)}{(currentTrainingAnnouncementPage.channels ?? []).map((item, index) => <label className="create-check" key={item}><input type="checkbox" defaultChecked={index < 2} /> {item}</label>)}</article>
            <article className="assets-table-card create-side-card"><h2>Additional Settings</h2>{(currentTrainingAnnouncementPage.settings ?? []).map((item, index) => <label className="create-check" key={item}><input type="checkbox" defaultChecked={index === 2} /> {item}</label>)}</article>
          </aside>
        </section>
      ) : (
      <section className="announcements-layout dashboard-announcements-layout training-json-announcements-layout">
        <div className="announcements-main dashboard-announcements-main">
          <section className="announcements-page-head dashboard-announcements-head">
            <h1>{currentTrainingAnnouncementPage.title ?? trainingAnnouncements.title ?? 'Announcements'}</h1>
            <p>{currentTrainingAnnouncementPage.subtitle ?? trainingAnnouncements.subtitle ?? 'Manage internal communications and company-wide updates.'}</p>
          </section>

          <section className="announcements-stats-grid dashboard-stats-grid">
            {announcementStats.map(({ id, label, value, tone }) => (
              <article className={`assets-table-card announcements-stat-card dashboard-stat-card${_announcementStatClass({ id, highlightClass: `${id}-highlight` }, activeTrainingAnnouncementView)}`} key={id ?? label}>
                <span className={`announcements-stat-icon ${tone}`}>
                  <span className="announcements-stat-icon-core"></span>
                </span>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                </div>
              </article>
            ))}
          </section>

          <section className="announcements-tabs-row dashboard-tabs-row">
            <div className="announcements-tabs dashboard-tabs">
              {trainingAnnouncementNav.map(([view, tab]) => (
                <button key={view} type="button" className={activeTrainingAnnouncementView === view ? 'active' : ''} onClick={() => setActiveTrainingAnnouncementView(view)}>{tab}</button>
              ))}
              <button type="button" onClick={() => setActiveTrainingAnnouncementView('create')}>Drafts</button>
            </div>
            <button type="button" className="assets-inline-link dashboard-analytics-link">View Analytics</button>
          </section>

          {activeTrainingAnnouncementView === 'scheduled' && currentTrainingAnnouncementPage.timeline ? (
            <section className="assets-table-card schedule-timeline-card">
              <h3>Schedule Timeline</h3>
              <div className="schedule-timeline-grid">
                {currentTrainingAnnouncementPage.timeline.map(({ label, value }) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
              </div>
            </section>
          ) : null}

          {activeTrainingAnnouncementView === 'expired' && currentTrainingAnnouncementPage.summaryCards ? (
            <section className="expired-summary-grid">
              {currentTrainingAnnouncementPage.summaryCards.map(({ label, value, note, icon }) => (
                <article className="assets-table-card expired-summary-card" key={label}>
                  <div><small>{label}</small><strong>{value}</strong><span>{note}</span></div>
                  <span className={`expired-summary-icon ${icon}`}></span>
                </article>
              ))}
            </section>
          ) : null}

          <section className="announcements-filters-row dashboard-filters-row">
            <label className="assets-search-field dashboard-search-field">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder={trainingAnnouncements.filterSearchPlaceholder ?? 'Search by title...'} />
            </label>
            <select defaultValue="All Types"><option>All Types</option></select>
            <select defaultValue="All Categories"><option>All Categories</option></select>
            <button type="button" className="assets-filter-btn">Filter</button>
            <button type="button" className="assets-filter-btn">Sort: Latest First</button>
          </section>

          <section className="announcements-list-wrap dashboard-announcements-list">
            {currentTrainingAnnouncementItems.map((item, index) => (
              <article className={`assets-table-card announcement-card dashboard-announcement-card ${item.featured ? 'featured dashboard-featured-card' : 'compact dashboard-compact-card'}`} key={item.title}>
                <div className={`announcement-card-shell ${item.featured ? 'featured' : 'compact'}`}>
                  {!item.featured ? <span className={`announcement-row-icon ${item.tone}`}></span> : null}
                  <div className="announcement-card-body">
                    <div className="announcement-card-head dashboard-announcement-head">
                      <div>
                        <h3>{item.title}</h3>
                        <div className="announcement-tags dashboard-announcement-tags">
                          <span className={`announcement-status ${item.status.toLowerCase()}`}>{item.status}</span>
                          <span className="announcement-label">{item.tag}</span>
                          {item.emphasis ? <span className="announcement-label danger">{item.emphasis}</span> : null}
                          {item.expiry ? <span className="expired-inline-note">{item.expiry}</span> : null}
                          {item.publishIn ? <span className="scheduled-publish-note">{item.publishIn}</span> : null}
                        </div>
                      </div>
                      <button type="button" className="announcement-menu-btn" aria-label={`More options for ${item.title}`}><span></span><span></span><span></span></button>
                    </div>
                    <p>{item.body}</p>
                    {item.details ? <div className="expired-detail-box"><p>{item.details}</p></div> : null}
                    {item.signoff ? <p className="announcement-signoff">{item.signoff}</p> : null}
                    {item.fileName ? (
                      <div className="announcement-file dashboard-announcement-file">
                        <span className="announcement-file-badge">PDF</span>
                        <div className="announcement-file-copy">
                          <strong>{item.fileName}</strong>
                          <span>{item.fileMeta}</span>
                        </div>
                        <button type="button" className="announcement-file-download" aria-label="Download attachment">
                          <span className="announcement-file-download-icon"></span>
                        </button>
                      </div>
                    ) : null}
                    <div className="announcement-meta dashboard-announcement-meta">
                      <span>{item.metaDate}{item.metaTime ? ` - ${item.metaTime}` : ''}</span>
                      <span>{item.author}</span>
                      <span className="announcement-meta-views">{item.views}</span>
                    </div>
                  </div>
                </div>
                {index === 0 ? (
                  <div className="announcement-menu-popover dashboard-menu-popover">
                    {['Star', 'Save', 'Share'].map((action) => <button key={action} type="button">{action}</button>)}
                    <button type="button" className="danger">Report</button>
                  </div>
                ) : null}
              </article>
            ))}
          </section>
          <footer className="announcements-footer dashboard-announcements-footer">
            <span>{currentTrainingAnnouncementPage.summary ?? trainingAnnouncements.summary ?? 'Showing 1 to 5 of 24 announcements'}</span>
            <div className="announcements-pagination">
              {(trainingAnnouncements.pagination ?? ['1', '2', '3', '...', '5']).map((page, index) => <button type="button" key={page} className={index === 0 ? 'active' : ''}>{page}</button>)}
            </div>
          </footer>
        </div>

        <aside className="announcements-side dashboard-announcements-side">
          <article className="assets-table-card announcements-side-card dashboard-side-card">
            <h3>Announcement Overview</h3>
            <div className="announcements-donut">
              <div className="announcements-donut-ring"><strong>24</strong><span>24 Total</span></div>
            </div>
            <div className="announcements-legend dashboard-overview-legend">
              <span><i className="blue"></i>Active</span>
              <span><i className="violet"></i>Drafts</span>
              <span><i className="slate"></i>Expired</span>
              <span><i className="amber"></i>Scheduled</span>
            </div>
          </article>

          <article className="assets-table-card announcements-side-card dashboard-side-card">
            <h3>{activeTrainingAnnouncementView === 'all' ? 'Top Performing' : `${currentTrainingAnnouncementPage.title ?? 'Announcement'} Insights`}</h3>
            <div className="announcements-ranking">
              {(activeTrainingAnnouncementView === 'all' ? announcementTopPerformers : currentTrainingAnnouncementInsights).map(({ label, value }, index) => <div key={label}><em>{index + 1}</em><span>{label}</span><strong>{value}</strong></div>)}
            </div>
          </article>

          <article className="assets-table-card announcements-side-card dashboard-side-card">
            <h3>Recent Activity</h3>
            <div className="announcements-activity">
              {(currentTrainingAnnouncementPage.recent ?? announcementActivity).map(({ title, meta, tone = 'blue' }) => <div key={title}><span className={`dot ${tone}`}></span><div><strong>{title}</strong><small>{meta}</small></div></div>)}
            </div>
          </article>

          <article className="assets-table-card announcements-side-card dashboard-side-card">
            <h3>Quick Actions</h3>
            <div className="announcements-quick-actions">
              {[
                ['create', 'Create Announcement'],
                ['document', 'Schedule Post'],
                ['settings', 'Download Report'],
                ['analytics', 'Open Analytics'],
              ].map(([icon, item]) => <button type="button" key={item} aria-label={item}><span className={`quick-action-icon ${icon}`}></span></button>)}
            </div>
          </article>
        </aside>
      </section>
      )}
    </section>
  )

  const myLearningContent = (
    <section className="training-json-learning-page">
      <div className="training-json-learning-main">
        <header className="training-json-learning-title">
          <h1>{myLearning.title}</h1>
          <p>{myLearning.subtitle}</p>
        </header>

        <nav className="training-json-learning-tabs" aria-label="My learning filters">
          {myLearning.tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              className={activeLearningTab === tab.label ? 'active' : ''}
              onClick={() => setActiveLearningTab(tab.label)}
            >
              {tab.label}{tab.count ? <span>{tab.count}</span> : null}
            </button>
          ))}
        </nav>

        <div className={`training-json-learning-toolbar ${isCompletedLearning || isFavoriteLearning || isOverdueLearning ? 'completed' : ''} ${isOverdueLearning ? 'overdue' : ''}`}>
          <label>
            <span aria-hidden="true"></span>
            <input
              type="search"
              placeholder={activeLearningData.searchPlaceholder}
              aria-label="Search in my learning"
            />
          </label>
          <button type="button" className="training-json-sort-btn">{activeLearningData.sortLabel}</button>
          {activeLearningData.categoryLabel ? <button type="button" className="training-json-category-btn">{activeLearningData.categoryLabel}</button> : null}
          <button type="button" className="training-json-filter-btn" aria-label="Filter courses"><i></i></button>
        </div>

        {activeLearningData.notice ? (
          <div className={`training-json-learning-notice ${activeLearningData.notice.tone}`}>
            <span></span>
            <div>
              {activeLearningData.notice.title ? <strong>{activeLearningData.notice.title}</strong> : null}
              <p>{activeLearningData.notice.text}</p>
            </div>
          </div>
        ) : null}

        <article className={`training-json-learning-list training-json-card ${isCompletedLearning ? 'completed' : ''} ${isFavoriteLearning ? 'favorites' : ''} ${isOverdueLearning ? 'overdue' : ''}`}>
          {activeLearningCourses.map((course) => (
            <div key={course.title} className="training-json-learning-row">
              <span className={`training-json-learning-art ${course.visual}`}></span>
              <div className="training-json-learning-copy">
                <strong>{course.title}</strong>
                <div>
                  <span>{isCompletedLearning ? course.completedDate : isOverdueLearning ? course.startedOn : course.due ?? course.meta}</span>
                  <span>{isCompletedLearning ? course.duration : isOverdueLearning ? course.due : course.timeLeft ?? course.category}</span>
                </div>
              </div>
              {isCompletedLearning || isFavoriteLearning || isOverdueLearning ? (
                <em className="completed-pill">{course.status}</em>
              ) : course.tag ? (
                <em>{course.tag}</em>
              ) : (
                <span className="training-json-learning-spacer"></span>
              )}
              <div className="training-json-learning-progress">
                <div>
                  <span>{isCompletedLearning ? `${course.progress}% Complete` : isFavoriteLearning && course.progress === 100 ? `${course.progress}%` : isOverdueLearning ? course.due : 'Progress'}</span>
                  {!isCompletedLearning && !isOverdueLearning ? <strong>{course.progress}%</strong> : null}
                </div>
                <i><b className={isCompletedLearning ? 'green' : course.tone} style={{ width: `${course.progress}%` }}></b></i>
              </div>
              <button
                type="button"
                onClick={() => {
                  if ((isCompletedLearning || isFavoriteLearning) && course.certificate) setSelectedCertificate(course.certificate)
                }}
              >
                {course.action}
              </button>
              <button type="button" className="training-json-row-menu" aria-label={`More actions for ${course.title}`}></button>
            </div>
          ))}
        </article>

        <div className="training-json-learning-pagination">
          <span>{activeLearningData.pagination.summary}</span>
          <div>
            <button type="button" aria-label="Previous page"></button>
            {activeLearningData.pagination.pages
              ? activeLearningData.pagination.pages.map((page) => <strong key={page} className={page === activeLearningData.pagination.current ? 'active' : ''}>{page}</strong>)
              : <strong>{myLearning.pagination.current}</strong>}
            <button type="button" aria-label="Next page"></button>
          </div>
        </div>
      </div>

      <aside className="training-json-learning-side">
        {isCompletedLearning ? (
          <article className="training-json-card training-json-overview-card completed">
            <h2>{completedLearning.overview.title}</h2>
            <div className="training-json-donut completed"><strong>{completedLearning.overview.total}</strong><span>{completedLearning.overview.label}</span></div>
            <div className="training-json-completed-metrics">
              {completedLearning.overview.metrics.map((metric) => (
                <div key={metric.label} className={metric.tone}><small>{metric.label}</small><strong>{metric.value}</strong></div>
              ))}
            </div>
          </article>
        ) : isFavoriteLearning || isOverdueLearning ? (
          <article className={`training-json-card training-json-overview-card ${isOverdueLearning ? 'overdue' : 'favorites'}`}>
            <h2>{activeLearningData.overview.title}</h2>
            <div className={`training-json-donut ${isOverdueLearning ? 'overdue' : 'favorites'}`}><strong>{activeLearningData.overview.total}</strong><span>{activeLearningData.overview.label}</span></div>
            <div className="training-json-completed-metrics four">
              {activeLearningData.overview.metrics.map((metric) => (
                <div key={metric.label} className={metric.tone}><small>{metric.label}</small><strong>{metric.value}</strong></div>
              ))}
            </div>
            <div className="training-json-daily-streak">
              <small>{activeLearningData.overview.streak.label}</small>
              <strong>{activeLearningData.overview.streak.value}</strong>
              <i></i>
            </div>
          </article>
        ) : (
          <article className="training-json-card training-json-overview-card">
            <h2>{myLearning.overview.title}</h2>
            <div className="training-json-donut"><strong>{myLearning.overview.percent}</strong><span>{myLearning.overview.label}</span></div>
            <div className="training-json-overview-legend">
              {myLearning.overview.legend.map((item) => (
                <div key={item.label}><span className={item.tone}></span><small>{item.label}</small><strong>{item.value}</strong></div>
              ))}
            </div>
            <button type="button">{myLearning.overview.link}</button>
          </article>
        )}

        {myLearning.summaryCards.map((card) => (
          <article key={card.label} className="training-json-card training-json-mini-stat">
            <span className={card.tone}></span>
            <div><small>{card.label}</small><strong>{card.value}</strong></div>
          </article>
        ))}

        <article className={`training-json-card training-json-learning-reco ${isFavoriteLearning || isOverdueLearning ? 'compact' : ''}`}>
          <div className="training-json-reco-title-row">
            <h2>{(activeLearningData.recommendations ?? myLearning.recommendations).title}</h2>
            {(activeLearningData.recommendations ?? myLearning.recommendations).link ? <button type="button">{(activeLearningData.recommendations ?? myLearning.recommendations).link}</button> : null}
          </div>
          {(activeLearningData.recommendations ?? myLearning.recommendations).items.map((item) => (
            <div key={item.title} className="training-json-learning-reco-row">
              <span className={`training-json-learning-reco-art ${item.visual}`}></span>
              <div>
                {!isFavoriteLearning && !isOverdueLearning ? <em>Course</em> : null}
                <strong>{item.title}</strong>
                <small>{item.duration} <b></b> {item.level ?? ''} <b></b> {item.rating}</small>
              </div>
            </div>
          ))}
          {(activeLearningData.recommendations ?? myLearning.recommendations).action ? <button type="button">{(activeLearningData.recommendations ?? myLearning.recommendations).action}</button> : null}
        </article>
      </aside>
    </section>
  )

  if (activeTrainingView === 'employee-portal') return employeePortalContent

  return (
    <div className={`employee-page training-json-page ${activeTrainingView !== 'dashboard' ? 'learning-active' : ''} ${isGoalModalOpen ? 'goals-active' : ''}`}>
      <aside className="training-json-sidebar">
        <button type="button" className="training-json-brand" onClick={() => setActiveTrainingView('dashboard')}>
          <span></span>
          <strong>{data.brand.name}</strong>
        </button>

        <nav className="training-json-nav" aria-label="Training navigation">
          {data.sidebar.map((section) => (
            <div key={section.title} className="training-json-nav-section">
              <small>{section.title}</small>
              {section.items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={activeTrainingView === item.id ? 'active' : ''}
                  onClick={() => handleTrainingNav(item)}
                >
                  <i aria-hidden="true"></i>
                  <span>{item.label}</span>
                  {item.badge ? <em>{item.badge}</em> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <button type="button" className="training-json-profile" onClick={() => setView('employee-profile')}>
          <span>{initials}</span>
          <div>
            <strong>{data.user.name}</strong>
            <small>{activeTrainingView === 'dashboard' ? data.user.role : 'EMP1234'}</small>
          </div>
          <i aria-hidden="true"></i>
        </button>
      </aside>

      <main className="training-json-main">
        <header className="training-json-topbar">
          <label>
            <span aria-hidden="true"></span>
            <input type="search" placeholder={activeTrainingView === 'dashboard' ? data.searchPlaceholder : 'Search courses, certificates, topics...'} aria-label="Search training courses" />
          </label>
          <button type="button" className="training-json-alert" aria-label="Notifications"><span>3</span></button>
          <button type="button" className="training-json-account" onClick={() => setView('employee-profile')}>
            <div>
              <strong>{data.user.name}</strong>
              <small>{activeTrainingView === 'dashboard' ? data.user.department : 'Learning Manager'}</small>
            </div>
            <span>{userInitial}</span>
          </button>
        </header>

        <div className={isGoalModalOpen ? 'training-json-goal-blur' : ''}>
          {activeTrainingView === 'my-learning'
            ? myLearningContent
            : activeTrainingView === 'course-catalog'
              ? courseCatalogContent
              : activeTrainingView === 'learning-paths'
                ? learningPathsContent
                : activeTrainingView === 'certificates'
                  ? certificatesContent
                  : activeTrainingView === 'history'
                    ? learningHistoryContent
                    : activeTrainingView === 'saved'
                      ? savedCoursesContent
                      : activeTrainingView === 'skills'
                        ? skillsContent
                        : activeTrainingView === 'assessments'
                          ? assessmentsContent
                          : activeTrainingView === 'help'
                            ? helpSupportContent
                            : activeTrainingView === 'support-tickets'
                            ? supportTicketsContent
                            : activeTrainingView === 'faqs'
                              ? faqsContent
                              : activeTrainingView === 'announcements'
                                ? announcementsContent
                                : dashboardContent}
        </div>

        {isGoalModalOpen ? (
          <div className="training-json-goal-overlay" role="dialog" aria-modal="true" aria-label="Create New Goal">
            <article className="training-json-goal-modal">
              <header>
                <h2>Create New Goal</h2>
                <button type="button" aria-label="Close goal form" onClick={() => setActiveTrainingView('dashboard')}>x</button>
              </header>
              <nav className="training-json-goal-steps" aria-label="Goal creation steps">
                {['Goal Details', 'Milestones', 'Schedule', 'Review'].map((step, index) => (
                  <span key={step} className={index === 0 ? 'active' : ''}>
                    <strong>{index + 1}</strong>
                    <small>{step}</small>
                  </span>
                ))}
              </nav>
              <section className="training-json-goal-section">
                <h3>Basic Information</h3>
                <label className="training-json-goal-field wide">
                  <span>Goal Title <em>*</em><small>0/100</small></span>
                  <input type="text" placeholder="e.g., Complete Data Analytics Course" />
                </label>
                <div className="training-json-goal-grid">
                  <label className="training-json-goal-field">
                    <span>Goal Type</span>
                    <select defaultValue="Course Completion">
                      <option>Course Completion</option>
                      <option>Skill Improvement</option>
                      <option>Certification</option>
                    </select>
                  </label>
                  <label className="training-json-goal-field">
                    <span>Linked To (Optional)</span>
                    <select defaultValue="">
                      <option value="">Select a learning path or course</option>
                      <option>Data Analytics Fundamentals</option>
                      <option>Leadership Development Path</option>
                    </select>
                  </label>
                </div>
                <label className="training-json-goal-field wide">
                  <span>Description (Optional)<small>0/300</small></span>
                  <textarea rows="4" placeholder="Add some context or specific outcomes you want to achieve..."></textarea>
                </label>
              </section>
              <section className="training-json-goal-section">
                <h3>Parameters</h3>
                <div className="training-json-goal-grid three">
                  <label className="training-json-goal-field">
                    <span>Target Completion</span>
                    <input type="date" />
                  </label>
                  <label className="training-json-goal-field">
                    <span>Priority</span>
                    <select defaultValue="Medium">
                      <option>Medium</option>
                      <option>High</option>
                      <option>Low</option>
                    </select>
                  </label>
                  <label className="training-json-goal-field">
                    <span>Category</span>
                    <select defaultValue="Technical Skills">
                      <option>Technical Skills</option>
                      <option>Leadership</option>
                      <option>Compliance</option>
                    </select>
                  </label>
                </div>
              </section>
              <footer>
                <button type="button" onClick={() => setActiveTrainingView('dashboard')}>Cancel</button>
                <button type="button">Next Step +</button>
              </footer>
            </article>
          </div>
        ) : null}

        {selectedCertificate ? (
          <div className="training-json-certificate-overlay" role="dialog" aria-modal="true" aria-label={`${selectedCertificate.course} certificate`}>
            <article className="training-json-certificate-modal">
              <header>
                <div>
                  <span>EduFlow</span>
                  <h2>{selectedCertificate.title}</h2>
                </div>
                <button type="button" aria-label="Close certificate" onClick={() => setSelectedCertificate(null)}>x</button>
              </header>
              <section className="training-json-certificate-paper">
                <div className="training-json-certificate-seal"></div>
                <p>This certifies that</p>
                <h3>{selectedCertificate.issuedTo}</h3>
                <p>successfully completed</p>
                <strong>{selectedCertificate.course}</strong>
                <div className="training-json-certificate-meta">
                  <div><small>Certificate ID</small><span>{selectedCertificate.id}</span></div>
                  <div><small>Completed On</small><span>{selectedCertificate.completedOn}</span></div>
                  <div><small>Duration</small><span>{selectedCertificate.duration}</span></div>
                  <div><small>Score</small><span>{selectedCertificate.score}</span></div>
                </div>
                <div className="training-json-certificate-skills">
                  {selectedCertificate.skills.map((skill) => <span key={skill}>{skill}</span>)}
                </div>
                <footer>
                  <div><small>Issued By</small><span>{selectedCertificate.issuedBy}</span></div>
                  <em>{selectedCertificate.credential}</em>
                </footer>
              </section>
              <section className="training-json-certificate-menu">
                {completedLearning.menuActions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    className={action.tone}
                    onClick={() => {
                      if (action.label === 'View Details') {
                        setSelectedCourseDetails({
                          ...(completedLearning.detailsFeedback ?? {}),
                          course: selectedCertificate.course,
                        })
                      }
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </section>
              <div className="training-json-certificate-actions">
                <button type="button">Download Certificate</button>
                <button type="button" onClick={() => setSelectedCertificate(null)}>Close</button>
              </div>
            </article>
          </div>
        ) : null}

        {selectedCourseDetails ? (
          <div className="training-course-details-overlay" role="dialog" aria-modal="true" aria-label={selectedCourseDetails.title}>
            <article className="training-course-details-modal">
              <header>
                <h2>{selectedCourseDetails.title}</h2>
                <button type="button" aria-label="Close course details" onClick={() => setSelectedCourseDetails(null)}>x</button>
              </header>
              <section className="training-course-details-body">
                <div className="training-course-details-left">
                  <div className="course-details-title-row">
                    <span className="course-details-shield"></span>
                    <div>
                      <h3>{selectedCourseDetails.course}</h3>
                      <p>Completed on: <strong>{selectedCourseDetails.completedOn}</strong><i></i>Duration: <strong>{selectedCourseDetails.duration}</strong></p>
                    </div>
                    <em>{selectedCourseDetails.status}</em>
                  </div>
                  <article className="course-continue-card">
                    <h4>{selectedCourseDetails.continueTitle}</h4>
                    <p>{selectedCourseDetails.continueText}</p>
                    <button type="button" className="course-start-btn"><strong>{selectedCourseDetails.startLabel}</strong><small>{selectedCourseDetails.startNote}</small><span></span></button>
                    <button type="button" className="course-resume-btn"><strong>{selectedCourseDetails.resumeLabel}</strong><small>{selectedCourseDetails.resumeNote}</small><span></span></button>
                  </article>
                  <article className="course-about-card">
                    <h4>{selectedCourseDetails.aboutTitle}</h4>
                    <p>{selectedCourseDetails.about}</p>
                    <dl>
                      {(selectedCourseDetails.facts ?? []).map((fact) => (
                        <div key={fact.label}>
                          <dt>{fact.label}</dt>
                          <dd>{fact.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                </div>
                <div className="training-course-details-right">
                  <section className="course-feedback-card">
                    <h4>{selectedCourseDetails.feedbackTitle}</h4>
                    <p>{selectedCourseDetails.feedbackText}</p>
                    <div className="course-stars">★★★★<span>☆</span></div>
                    <textarea rows="5" placeholder={selectedCourseDetails.placeholder}></textarea>
                    <button type="button">{selectedCourseDetails.submitLabel}</button>
                  </section>
                  <section className="course-reviews-card">
                    <div className="course-reviews-head"><h4>{selectedCourseDetails.reviewsTitle}</h4><button type="button">Most Recent</button></div>
                    <div className="course-rating-grid">
                      <div><strong>{selectedCourseDetails.rating}</strong><span>★★★★★</span><small>{selectedCourseDetails.reviewCount}</small></div>
                      <div className="course-rating-bars">
                        {(selectedCourseDetails.ratingBreakdown ?? []).map((row) => <p key={row.stars}><span>{row.stars}★</span><i><b style={{ width: `${row.width}%` }}></b></i><em>{row.percent}</em></p>)}
                      </div>
                    </div>
                    <div className="course-review-list">
                      {(selectedCourseDetails.reviews ?? []).map((review) => (
                        <article key={review.name}>
                          <span className="course-review-avatar">{review.name.charAt(0)}</span>
                          <div><strong>{review.name}</strong><small>{review.date}</small><p>{review.text}</p></div>
                          <em>{review.rating}</em>
                        </article>
                      ))}
                    </div>
                  </section>
                </div>
              </section>
              <footer><button type="button" onClick={() => setSelectedCourseDetails(null)}>Close</button></footer>
            </article>
          </div>
        ) : null}

        {showTicketModal && supportTickets ? (
          <div className="training-json-ticket-modal-overlay" role="dialog" aria-modal="true" aria-label={supportTickets.modal.title}>
            <article className="training-json-ticket-modal">
              <header><div><h2>{supportTickets.modal.title}</h2><p>{supportTickets.modal.subtitle}</p></div><button type="button" aria-label="Close ticket form" onClick={() => setShowTicketModal(false)}>x</button></header>
              <div className="training-json-ticket-form-grid">
                <label><span>Category</span><select>{supportTickets.modal.categories.map((option) => <option key={option}>{option}</option>)}</select></label>
                <label><span>Priority</span><select>{supportTickets.modal.priorities.map((option) => <option key={option}>{option}</option>)}</select></label>
              </div>
              <label className="training-json-ticket-field"><span>Subject</span><input type="text" placeholder={supportTickets.modal.subjectPlaceholder} /></label>
              <label className="training-json-ticket-field"><span>Description</span><textarea rows="5" placeholder={supportTickets.modal.descriptionPlaceholder}></textarea><small>0 / 1000</small></label>
              <div className="training-json-ticket-upload"><span>Attachments</span><button type="button"><strong>{supportTickets.modal.attachmentHelp}</strong><small>{supportTickets.modal.attachmentTypes}</small></button></div>
              <footer><button type="button" onClick={() => setShowTicketModal(false)}>{supportTickets.modal.cancelLabel}</button><button type="button" onClick={() => setShowTicketModal(false)}>{supportTickets.modal.submitLabel}</button></footer>
            </article>
          </div>
        ) : null}

        <footer className="training-json-footer">
          <div>{data.footerLinks.map((link) => <button key={link} type="button">{link}</button>)}</div>
          <span>{data.brand.copyright}</span>
        </footer>
      </main>
    </div>
  )
}
function _employeeCompanyDashboard() {
  const dashboardData = injectDisplayName(employeeDashboardData, displayName)
  const header = dashboardData.header ?? {}
  const sections = dashboardData.sections ?? []
  const cards = dashboardData.cards ?? {}
  const weekView = dashboardData.weekView ?? {}
  const weekDays = weekView.days ?? []
  const timeSlots = weekView.timeSlots ?? []
  const notifications = dashboardData.notifications ?? {}
  const notificationItems = notifications.items ?? []
  const [showNotifications, setShowNotifications] = l.useState(false)
  const [notificationTab, setNotificationTab] = l.useState('all')
  const [notificationState, setNotificationState] = l.useState(() =>
    notificationItems.map((item, index) => ({
      ...item,
      id: item.title ?? `notification-${index}`,
      unread: item.unread ?? true,
    })),
  )
  const visibleNotifications = notificationTab === 'unread'
    ? notificationState.filter((item) => item.unread)
    : notificationState
  const sidebarIcon = (kind) => {
    if (kind === 'dashboard') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.7" />
          <path d="M10 10 13.4 6.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="10" cy="10" r="1.2" fill="currentColor" />
        </svg>
      )
    }
    if (kind === 'apply') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M6 3.8v2.1M14 3.8v2.1M4.5 7.2h11M5.2 5.4h9.6a.9.9 0 0 1 .9.9v8.4a.9.9 0 0 1-.9.9H5.2a.9.9 0 0 1-.9-.9V6.3a.9.9 0 0 1 .9-.9Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10 9v4M8 11h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'requests') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M7.2 5.5h8.1M7.2 10h8.1M7.2 14.5h5.2M4.8 5.5h.01M4.8 10h.01M4.8 14.5h.01" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'calendar') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5.8 3.8v2M14.2 3.8v2M4.4 7.1h11.2M5.1 5.2h9.8a.9.9 0 0 1 .9.9v8.5a.9.9 0 0 1-.9.9H5.1a.9.9 0 0 1-.9-.9V6.1a.9.9 0 0 1 .9-.9Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'balance') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="3.8" y="5.2" width="12.4" height="9.6" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12.2 10h1.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    }
    if (kind === 'policy') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5.2 4.8h7.9a1 1 0 0 1 1 1v9.4l-2.5-1.5-2.1 1.5-2.1-1.5-2.2 1.5V5.8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      )
    }
    if (kind === 'timesheet') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 6.8v3.6l2.3 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    }
    if (kind === 'help') {
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5.4 14.6v-4.2a4.6 4.6 0 1 1 9.2 0v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="3.8" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" />
          <rect x="13.6" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )
    }
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 13v-.1M8.3 7.8a2 2 0 1 1 3.2 1.6c-.8.6-1.3 1.1-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  const navIconByLabel = {
    'Leave Dashboard': 'dashboard',
    'Apply Leave': 'apply',
    'My Leave Requests': 'requests',
    'Leave Calendar': 'calendar',
    'Leave Balance': 'balance',
    'Leave Policies': 'policy',
    'Timesheet': 'timesheet',
    'Help Desk': 'help',
    'FAQ': 'faq',
  }

  return (
    <div className="employee-page leave-dashboard-page">
      <div className="employee-shell leave-dashboard-shell">
        <aside className="leave-dashboard-sidebar">
          <div className="leave-dashboard-brand">
            <div className="leave-dashboard-brand-mark">H</div>
            <strong>HRMS</strong>
          </div>

          <div className="leave-dashboard-sidebar-group">
            <span>{dashboardData.sidebarTitle ?? 'Leave Management'}</span>
            {sections.map(({ label, view, badge, active }) => (
              <button
                type="button"
                key={label}
                className={`leave-dashboard-sidebar-link ${(e === view || active) ? 'active' : ''}`}
                onClick={() => _setView(view)}
              >
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
                {badge ? <em>{badge}</em> : null}
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.policyTitle ?? 'Team Policy'}</span>
            {(dashboardData.policyLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => _setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.supportTitle ?? 'Support'}</span>
            {(dashboardData.supportLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => _setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-logout-section">
            <button
              type="button"
              className="leave-dashboard-sidebar-link"
              onClick={() => {
                if (confirm('Are you sure you want to logout?')) {
                  _setView('login')
                }
              }}
            >
              <i>{sidebarIcon('LogOut')}</i>
              <strong>Logout</strong>
            </button>
          </div>
        </aside>

        <main className="employee-main leave-dashboard-main">
          <header className="leave-dashboard-topbar">
            <div>
              <h1>{header.title ?? 'Leave Dashboard'}</h1>
              <p>{header.subtitle ?? 'Overview of your leave balance, upcoming leaves and team availability'}</p>
            </div>
            <div className="leave-dashboard-topbar-actions">
              <button type="button" className="leave-dashboard-switcher">{header.switcherLabel ?? 'Portal Switcher'}</button>
              <div className="leave-dashboard-notification-anchor">
                <button type="button" className="leave-dashboard-alert" aria-label="Notifications" aria-expanded={showNotifications} onClick={() => setShowNotifications((value) => !value)}><span></span></button>
                {showNotifications ? (
                  <article className="leave-dashboard-notification-popover">
                    <div className="leave-dashboard-notification-popover-head">
                      <strong>{notifications.title ?? 'Notification Center'}</strong>
                      <button
                        type="button"
                        onClick={() => setNotificationState((current) => current.map((item) => ({ ...item, unread: false })))}
                      >
                        {notifications.actionLabel ?? 'Mark all as read'}
                      </button>
                    </div>
                    <div className="leave-dashboard-notification-popover-tabs">
                      <button type="button" className={notificationTab === 'all' ? 'active' : ''} onClick={() => setNotificationTab('all')}>All</button>
                      <button type="button" className={notificationTab === 'unread' ? 'active' : ''} onClick={() => setNotificationTab('unread')}>Unread</button>
                    </div>
                    <div className="leave-dashboard-notification-popover-list">
                      {visibleNotifications.length ? visibleNotifications.map((item) => (
                        <article key={item.id}>
                          <i className={item.tone}>{item.icon ?? ''}</i>
                          <div>
                            <strong>{item.title}</strong>
                            <p>{item.message}</p>
                            <small>{item.time}</small>
                          </div>
                        </article>
                      )) : (
                        <article>
                          <div>
                            <strong>No unread notifications</strong>
                            <p>You're all caught up.</p>
                          </div>
                        </article>
                      )}
                    </div>
                    <button type="button" className="leave-dashboard-notification-popover-footer">View All Notifications</button>
                  </article>
                ) : null}
              </div>
              <button type="button" className="leave-dashboard-profile">
                <span>{userInitial}</span>
                <strong>{displayName}</strong>
                <small>{header.profileNote ?? 'Standard Plan'}</small>
              </button>
            </div>
          </header>

          <section className="leave-dashboard-summary">
            <article className="leave-dashboard-card">
              <div className="leave-dashboard-card-head">
                <strong>{cards.leaveBalance?.title ?? 'Leave Balance'}</strong>
                <span>{cards.leaveBalance?.badge ?? 'FY 2025'}</span>
              </div>
              <div className="leave-dashboard-balance-list">
                {(cards.leaveBalance?.items ?? []).map((item) => (
                  <div key={item.label}>
                    <div className="leave-dashboard-balance-row">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                    <div className="leave-dashboard-balance-track"><i className={item.tone} style={{ width: item.progress }}></i></div>
                  </div>
                ))}
              </div>
            </article>

            <article className="leave-dashboard-card">
              <div className="leave-dashboard-card-head stacked">
                <strong>{cards.quickApply?.title ?? 'Quick Apply'}</strong>
                <p>{cards.quickApply?.subtitle ?? 'Request leave instantly'}</p>
              </div>
              <div className="leave-dashboard-quick-list">
                {(cards.quickApply?.actions ?? []).map((item) => (
                  <button type="button" key={item.label} className={`tone-${item.tone ?? 'blue'}`} onClick={() => _setView('employee-apply-leave')}>
                    <span>{item.shortLabel ?? '+'}</span>
                    <strong>{item.label}</strong>
                    <em>&gt;</em>
                  </button>
                ))}
              </div>
            </article>

            <article className="leave-dashboard-card">
              <div className="leave-dashboard-card-head">
                <strong>{cards.teamAvailability?.title ?? 'Team Availability'}</strong>
              </div>
              <div className="leave-dashboard-availability">
                <div className="leave-dashboard-donut-wrap">
                  <div className="leave-dashboard-donut">
                    <div><strong>{cards.teamAvailability?.percentage ?? '72%'}</strong></div>
                  </div>
                </div>
                <div className="leave-dashboard-legend-list">
                  {(cards.teamAvailability?.items ?? []).map((item) => (
                    <div key={item.label}>
                      <i className={item.tone}></i>
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                  <small>{cards.teamAvailability?.footer ?? 'Total: 25'}</small>
                </div>
              </div>
            </article>

            <article className="leave-dashboard-card">
              <div className="leave-dashboard-card-head">
                <strong>{cards.holidays?.title ?? 'Upcoming Holidays'}</strong>
                <button type="button">{cards.holidays?.actionLabel ?? 'View All'}</button>
              </div>
              <div className="leave-dashboard-holiday-list">
                {(cards.holidays?.items ?? []).map((item) => (
                  <div key={item.title}>
                    <span>{item.date}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{item.day}</small>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="leave-dashboard-content">
            <article className="leave-dashboard-card leave-dashboard-calendar-card">
              <div className="leave-dashboard-card-head">
                <div className="leave-dashboard-calendar-head-main">
                  <strong className="leave-dashboard-calendar-title">{weekView.title ?? 'Week View'}</strong>
                  <div className="leave-dashboard-week-controls">
                  <button type="button" title="Previous week">â—€</button>
                  <span>{weekView.rangeLabel ?? 'May 12 - May 18, 2025'}</span>
                  <button type="button" title="Next week">â–¶</button>
                  </div>
                </div>
                <div className="leave-dashboard-calendar-actions">
                  <button type="button" className="primary">{weekView.todayLabel ?? 'Today'}</button>
                  <button type="button" className="filter-btn" title="Filters">âš™ï¸</button>
                </div>
              </div>

              <div className="leave-dashboard-calendar">
                <div className="leave-dashboard-calendar-grid">
                  <span className="time-spacer"></span>
                  {weekDays.map((day) => (
                    <div key={day.label} className={`day-head ${day.active ? 'active' : ''}`}>
                      <small>{day.label}</small>
                      <strong><span>{day.date}</span></strong>
                    </div>
                  ))}

                  {timeSlots.map((slot) => (
                    <Fragment key={slot.time}>
                      <span className="time-label">{slot.time}</span>
                      {weekDays.map((day) => {
                        const event = (weekView.events ?? []).find((item) => item.day === day.label && item.time === slot.time)
                        return (
                          <div key={`${slot.time}-${day.label}`} className={`calendar-cell ${day.active ? 'active' : ''}`}>
                            {event ? (
                              <article className={`leave-dashboard-event ${event.tone}`}>
                                <strong>{event.title}</strong>
                                <small>{event.note}</small>
                              </article>
                            ) : null}
                          </div>
                        )
                      })}
                    </Fragment>
                  ))}
                </div>
              </div>
            </article>

            <aside className="leave-dashboard-card leave-dashboard-notifications">
              <div className="leave-dashboard-card-head">
                <strong>{notifications.title ?? 'Notifications'}</strong>
                <button type="button">{notifications.actionLabel ?? 'Clear All'}</button>
              </div>
              <div className="leave-dashboard-notification-list">
                {notificationItems.map((item) => (
                  <article key={item.title}>
                    <i className={item.tone}>{item.icon ?? ''}</i>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      <small>{item.time}</small>
                    </div>
                  </article>
                ))}
              </div>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function EmployeeApplyLeavePage({ displayName, mockAppState, setShowSavePopup, applyEmployeeMockAction, setView }) {
  const dashboardData = injectDisplayName(employeeDashboardData, displayName)
  const leaveConfig = leaveManagementData ?? {}
  const header = dashboardData.header ?? {}
  const sections = dashboardData.sections ?? []
  const leaveBalance = mockAppState.employee?.leave?.leaveBalance ?? leaveConfig.leaveBalance ?? []
  const leaveTypeOptions = leaveBalance.map((item) => item.leaveType)
  const defaultLeaveType = leaveTypeOptions.includes('Sick Leave') ? 'Sick Leave' : leaveTypeOptions[0] ?? 'Casual Leave'
  const [formState, setFormState] = l.useState({
    leaveType: defaultLeaveType,
    fromDate: '2025-05-15',
    toDate: '2025-05-16',
    reason: 'Not feeling well and need rest for recovery.',
    isHalfDay: false,
    emergencyLeave: true,
    delegateTo: '',
    handoverNotes: 'The dashboard update task is currently in PR. Sarah will review and merge it by tomorrow afternoon.',
  })

  const sidebarIcon = (kind) => {
    if (kind === 'dashboard') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.7" /><path d="M10 10 13.4 6.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><circle cx="10" cy="10" r="1.2" fill="currentColor" /></svg>
    if (kind === 'apply') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="3.8" width="12" height="12.4" rx="2.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 7v6M7 10h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'requests') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 5.2h9.6M5.2 10h9.6M5.2 14.8h5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="4.2" cy="5.2" r=".9" fill="currentColor" /><circle cx="4.2" cy="10" r=".9" fill="currentColor" /><circle cx="4.2" cy="14.8" r=".9" fill="currentColor" /></svg>
    if (kind === 'calendar') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3.6" y="4.8" width="12.8" height="11.6" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 3.7v2.4M13.5 3.7v2.4M3.8 8h12.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'balance') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 4.8h7.9a1 1 0 0 1 1 1v9.4l-2.5-1.5-2.1 1.5-2.1-1.5-2.2 1.5V5.8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    if (kind === 'timesheet') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 6.8v3.6l2.3 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    if (kind === 'help') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.4 14.6v-4.2a4.6 4.6 0 1 1 9.2 0v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="3.8" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /><rect x="13.6" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /></svg>
    return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 13v-.1M8.3 7.8a2 2 0 1 1 3.2 1.6c-.8.6-1.3 1.1-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  }

  const navIconByLabel = {
    'Leave Dashboard': 'dashboard',
    'Apply Leave': 'apply',
    'My Leave Requests': 'requests',
    'Leave Calendar': 'calendar',
    'Leave Balance': 'balance',
    'Leave Policies': 'policy',
    'Timesheet': 'timesheet',
    'Help Desk': 'help',
    'FAQ': 'faq',
  }

  const updateField = (key, value) => setFormState((current) => ({ ...current, [key]: value }))
  const startDate = new Date(formState.fromDate)
  const endDate = new Date(formState.toDate)
  const duration = formState.isHalfDay
    ? 0.5
    : Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())
      ? 1
      : Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1)
  const selectedBalance = leaveBalance.find((item) => item.leaveType === formState.leaveType) ?? leaveBalance[0] ?? { balance: 8, total: 12 }
  const currentBalance = Number(selectedBalance.balance ?? 8)
  const remainingBalance = Math.max(0, currentBalance - duration)
  const leaveTypeShort = formState.leaveType === 'Sick Leave' ? 'SL' : formState.leaveType === 'Casual Leave' ? 'CL' : formState.leaveType === 'Comp-Off' ? 'CO' : 'AL'
  const donutSegments = `${(remainingBalance / Math.max(currentBalance, 1)) * 100}%`
  const miniCalendarDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const miniCalendarDates = [
    ['', '', '', '1', '2', '3'],
    ['4', '5', '6', '7', '8', '9', '10'],
    ['11', '12', '13', '14', '15', '16', '17'],
    ['18', '19', '20', '21', '22', '23', '24'],
    ['25', '', '', '', '', '', ''],
  ]

  const submitApplyLeave = (event) => {
    event.preventDefault()
    applyEmployeeMockAction('apply-leave', {
      type: formState.leaveType,
      fromDate: formState.fromDate,
      toDate: formState.toDate,
      days: duration,
      reason: formState.reason,
    })
    setShowSavePopup(true)
  }

  return (
    <div className="employee-page leave-dashboard-page">
      <div className="employee-shell leave-dashboard-shell">
        <aside className="leave-dashboard-sidebar">
          <div className="leave-dashboard-brand">
            <div className="leave-dashboard-brand-mark">H</div>
            <strong>HRMS</strong>
          </div>

          <div className="leave-dashboard-sidebar-group">
            <span>{dashboardData.sidebarTitle ?? 'Leave Management'}</span>
            {sections.map(({ label, view, badge, active }) => (
              <button
                type="button"
                key={label}
                className={`leave-dashboard-sidebar-link ${(view === 'employee-apply-leave' || active) ? 'active' : ''}`}
                onClick={() => setView(view)}
              >
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
                {badge ? <em>{badge}</em> : null}
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.policyTitle ?? 'Team Policy'}</span>
            {(dashboardData.policyLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.supportTitle ?? 'Support'}</span>
            {(dashboardData.supportLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-logout-section">
            <button type="button" className="leave-dashboard-sidebar-link" onClick={() => setView('login')}>
              <i>{sidebarIcon('LogOut')}</i>
              <strong>Logout</strong>
            </button>
          </div>
        </aside>

        <main className="employee-main leave-dashboard-main apply-leave-main">
          <header className="leave-dashboard-topbar apply-leave-topbar">
            <div>
              <h1>Apply Leave</h1>
              <p>Submit a leave request by providing the required details</p>
            </div>
            <div className="leave-dashboard-topbar-actions">
              <button type="button" className="leave-dashboard-switcher" onClick={() => setView('employee-leave-dashboard')}>Employee Portal</button>
              <button type="button" className="leave-dashboard-alert" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-dashboard-profile">
                <span>{userInitial}</span>
                <strong>{displayName}</strong>
                <small>Product Designer</small>
              </button>
            </div>
          </header>

          <section className="apply-leave-layout">
            <form className="apply-leave-form-card" onSubmit={submitApplyLeave}>
              <div className="apply-leave-card-head">
                <strong>Leave Details</strong>
                <span>Step 1 of 2</span>
              </div>

              <label className="apply-leave-field full">
                <span>Leave Type</span>
                <select value={formState.leaveType} onChange={(event) => updateField('leaveType', event.target.value)}>
                  {leaveTypeOptions.map((leaveType) => (
                    <option key={leaveType} value={leaveType}>{leaveType} ({leaveType === 'Sick Leave' ? 'SL' : leaveType === 'Casual Leave' ? 'CL' : leaveType === 'Comp-Off' ? 'CO' : 'AL'})</option>
                  ))}
                </select>
              </label>

              <div className="apply-leave-grid">
                <label className="apply-leave-field">
                  <span>From Date</span>
                  <input type="date" value={formState.fromDate} onChange={(event) => updateField('fromDate', event.target.value)} />
                </label>
                <label className="apply-leave-field">
                  <span>To Date</span>
                  <input type="date" value={formState.toDate} onChange={(event) => updateField('toDate', event.target.value)} />
                </label>
              </div>

              <div className="apply-leave-duration-row">
                <span>Total Leave Duration</span>
                <strong>{duration} {duration === 1 ? 'Day' : 'Days'}</strong>
              </div>

              <div className="apply-leave-toggle-grid">
                <label className="apply-leave-toggle-card">
                  <div>
                    <strong>Apply for Half-day</strong>
                    <small>Only for single day leaves</small>
                  </div>
                  <input type="checkbox" checked={formState.isHalfDay} onChange={(event) => updateField('isHalfDay', event.target.checked)} />
                  <span className="apply-leave-toggle-ui"></span>
                </label>
                <label className="apply-leave-toggle-card active">
                  <div>
                    <strong>Emergency Leave</strong>
                    <small>Flags for quick approval</small>
                  </div>
                  <input type="checkbox" checked={formState.emergencyLeave} onChange={(event) => updateField('emergencyLeave', event.target.checked)} />
                  <span className="apply-leave-toggle-ui"></span>
                </label>
              </div>

              <label className="apply-leave-field full">
                <span>Reason for Leave</span>
                <textarea rows="4" maxLength="500" value={formState.reason} onChange={(event) => updateField('reason', event.target.value)} />
                <small>{formState.reason.length}/500</small>
              </label>

              <div className="apply-leave-upload">
                <span>Attachments (Medical Certificate)</span>
                <div className="apply-leave-upload-box">
                  <i>+</i>
                  <strong>Click to upload or drag and drop</strong>
                  <small>PDF, JPG, PNG up to 5MB</small>
                </div>
              </div>

              <label className="apply-leave-field full">
                <span>Handover / Delegate Responsibilities to</span>
                <input type="text" placeholder="Search team members..." value={formState.delegateTo} onChange={(event) => updateField('delegateTo', event.target.value)} />
              </label>

              <label className="apply-leave-field full">
                <span>Handover Notes</span>
                <textarea rows="3" maxLength="500" value={formState.handoverNotes} onChange={(event) => updateField('handoverNotes', event.target.value)} />
                <small>{formState.handoverNotes.length}/500</small>
              </label>

              <div className="apply-leave-form-actions">
                <button type="button" className="secondary" onClick={() => setView('employee-dashboard')}>Cancel</button>
                <button type="submit" className="primary">Preview Leave</button>
              </div>
            </form>

            <aside className="apply-leave-preview-column">
              <article className="apply-leave-preview-card">
                <div className="apply-leave-card-head stacked">
                  <strong>Leave Preview</strong>
                  <p>Review your leave details and balance impact</p>
                </div>

                <div className="apply-leave-preview-type">
                  <i>{leaveTypeShort}</i>
                  <div>
                    <span>Leave Type</span>
                    <strong>{formState.leaveType} ({leaveTypeShort})</strong>
                  </div>
                </div>

                <div className="apply-leave-preview-meta">
                  <div>
                    <span>Duration</span>
                    <strong>{duration} Days</strong>
                  </div>
                  <div>
                    <span>Start Date</span>
                    <strong>{new Date(formState.fromDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                  </div>
                </div>

                <div className="apply-leave-balance-impact">
                  <strong>Balance Impact</strong>
                  <div className="apply-leave-balance-ring" style={{ background: `conic-gradient(#1fbf87 0 ${donutSegments}, #f44336 ${donutSegments} ${Math.min(100, (duration / Math.max(currentBalance, 1)) * 100 + Number.parseFloat(donutSegments))}%, #ecf1f8 0 100%)` }}>
                    <div>
                      <strong>{remainingBalance}</strong>
                      <span>Remaining</span>
                    </div>
                  </div>
                </div>

                <div className="apply-leave-impact-list">
                  <div><span>Current Balance</span><strong>{currentBalance.toFixed(1)}</strong></div>
                  <div className="deduct"><span>Deducted Leave</span><strong>-{duration.toFixed(1)}</strong></div>
                  <div className="result"><span>Balance After</span><strong>{remainingBalance.toFixed(1)}</strong></div>
                </div>

                <div className="apply-leave-note warning">
                  <strong>Policy Warning</strong>
                  <p>Sick leave exceeding 1 day requires a medical certificate upload to be approved.</p>
                </div>
                <div className="apply-leave-note danger">
                  <strong>LOP Notice</strong>
                  <p>If balance reaches 0, additional days will be considered Loss of Pay (LOP).</p>
                </div>
                <div className="apply-leave-note info">
                  <strong>Important Note</strong>
                  <p>Requests submitted after 5 PM will be processed by HR on the next working day.</p>
                </div>
              </article>

              <article className="apply-leave-mini-calendar-card">
                <strong>May 2025</strong>
                <div className="apply-leave-mini-calendar">
                  {miniCalendarDays.map((day) => <span key={day} className="day">{day}</span>)}
                  {miniCalendarDates.flat().map((date, index) => (
                    <span key={`${date}-${index}`} className={date === '15' || date === '16' ? 'active' : ''}>{date}</span>
                  ))}
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeProfilePage() {
  const personalProfile = mockAppState.employee?.personalInfo ?? {}
  const employmentProfile = mockAppState.employee?.employmentInfo ?? {}
  const [isProfileEditing, setIsProfileEditing] = l.useState(false)
  const [showAllActivities, setShowAllActivities] = l.useState(false)
  const [isPhotoUploading, setIsPhotoUploading] = l.useState(false)
  const profileFormRef = l.useRef(null)
  const profilePhotoInputRef = l.useRef(null)
  const activityCardConfig = uiData.employeeProfile?.activityCard ?? {}
  const profilePhoto = personalProfile.profilePhoto ?? {}
  const profilePhotoSrc = profilePhoto.dataUrl ?? ''
  const profileDisplayName = personalProfile.employee?.name ?? personalProfile.personalInfo?.fullName?.split(' ')[0] ?? 'Employee'
  const reportingManager = {
    name: 'Sanjana',
    role: 'Reporting Manager',
    availability: 'Available',
    phoneDisplay: '+91 9063322364',
    phoneValue: '919063322364',
    message: 'Hello Sanjana, I would like to connect with you.',
  }
  const profileStats = [
    ['2y 8m', 'Tenure'],
    ['95%', 'Performance'],
    ['8', 'Leaves Left'],
  ]
  const employmentDetails = [
    ['Joining Date', employmentProfile.employmentInfo?.joiningDate ?? '', 'joiningDate'],
    ['Designation', employmentProfile.employmentInfo?.designation ?? '', 'designation'],
    ['Employment Type', employmentProfile.employmentInfo?.employmentType ?? '', 'employmentType'],
    ['Work Location', employmentProfile.workLocation?.primary ?? '', 'workLocation'],
    ['Department', employmentProfile.employmentInfo?.department ?? '', 'department'],
    ['Employee ID', employmentProfile.employmentInfo?.employeeId ?? '', 'employeeId'],
  ]
  const personalInfo = [
    ['Full Name', personalProfile.personalInfo?.fullName ?? '', 'fullName'],
    ['Date of Birth', personalProfile.personalInfo?.dateOfBirth ?? '', 'dateOfBirth'],
    ['Gender', personalProfile.personalInfo?.gender ?? '', 'gender'],
    ['Contact', personalProfile.contactInfo?.phone ?? '', 'phone'],
    ['Email', personalProfile.contactInfo?.email ?? '', 'email'],
    ['Address', personalProfile.contactInfo?.address ?? '', 'address', 'full-line'],
  ]
  const activities = activityCardConfig.items ?? []
  const initialVisibleCount = Math.max(1, Number(activityCardConfig.initialVisibleCount ?? 3))
  const visibleActivities = showAllActivities ? activities : activities.slice(0, initialVisibleCount)
  const canToggleActivities = activities.length > initialVisibleCount
  const handleProfilePhotoChange = (event) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return
    if (!selectedFile.type.startsWith('image/')) {
      event.target.value = ''
      return
    }
    const reader = new FileReader()
    setIsPhotoUploading(true)
    reader.onload = () => {
      const nextDataUrl = typeof reader.result === 'string' ? reader.result : ''
      setMockAppState((state) =>
        updatePersonalInfo(state, {
          profilePhoto: {
            name: selectedFile.name,
            type: selectedFile.type,
            dataUrl: nextDataUrl,
            updatedAt: new Date().toISOString(),
          },
        }),
      )
      setShowSavePopup(true)
      setIsPhotoUploading(false)
      event.target.value = ''
    }
    reader.onerror = () => {
      setIsPhotoUploading(false)
      event.target.value = ''
    }
    reader.readAsDataURL(selectedFile)
  }
  const handleProfileEditToggle = () => {
    if (isProfileEditing) {
      const nextProfileValues = {}
      profileFormRef.current?.querySelectorAll('input[name], textarea[name]').forEach((field) => {
        nextProfileValues[field.name] = field.value
      })
      setMockAppState((state) =>
        updatePersonalInfo(
          updateEmploymentInfo(state, {
            employmentInfo: {
              ...state.employee.employmentInfo.employmentInfo,
              joiningDate: String(nextProfileValues.joiningDate ?? ''),
              designation: String(nextProfileValues.designation ?? ''),
              employmentType: String(nextProfileValues.employmentType ?? ''),
              department: String(nextProfileValues.department ?? ''),
              employeeId: String(nextProfileValues.employeeId ?? ''),
            },
            workLocation: {
              ...state.employee.employmentInfo.workLocation,
              primary: String(nextProfileValues.workLocation ?? ''),
            },
          }),
          {
            personalInfo: {
              ...state.employee.personalInfo.personalInfo,
              fullName: String(nextProfileValues.fullName ?? ''),
              dateOfBirth: String(nextProfileValues.dateOfBirth ?? ''),
              gender: String(nextProfileValues.gender ?? ''),
            },
            contactInfo: {
              ...state.employee.personalInfo.contactInfo,
              phone: String(nextProfileValues.phone ?? ''),
              email: String(nextProfileValues.email ?? ''),
              address: String(nextProfileValues.address ?? ''),
            },
          },
        ),
      )
      setShowSavePopup(true)
    }
    setIsProfileEditing((current) => !current)
  }

  return (
    <div className="employee-page company-dashboard-page employee-profile-page">
      <div className="employee-shell company-dashboard-shell">
        <EmployeeAssetsSidebar activeView="employee-profile" setView={_setView} />
        <main className="employee-main company-dashboard-main employee-profile-main">
          <header className="employee-profile-topbar">
            <div className="profile-title-row">
              <button type="button" className="secondary-btn compact-btn" onClick={() => _setView('employee-dashboard')} aria-label="Back to dashboard"></button>
              <h1>My Profile</h1>
            </div>
            <div className="company-topbar-actions">
              <input
                ref={profilePhotoInputRef}
                type="file"
                accept="image/*"
                className="profile-photo-input"
                onChange={handleProfilePhotoChange}
              />
              <button type="button" className="company-action-btn" onClick={() => profilePhotoInputRef.current?.click()}>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M5.2 6.4h2l1-1.6h3.6l1 1.6h2a1.8 1.8 0 0 1 1.8 1.8v5.6a1.8 1.8 0 0 1-1.8 1.8H5.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  <circle cx="10" cy="11" r="2.6" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                <span>{isPhotoUploading ? 'Uploading...' : profilePhotoSrc ? 'Change Photo' : 'Upload Photo'}</span>
              </button>
              <button type="button" className="company-action-btn primary" onClick={handleProfileEditToggle}>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M4.2 14.6 4.8 12l7.1-7.1a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8 15.2l-2.6.6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M10.8 6 14 9.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <span>{isProfileEditing ? 'Save Profile' : 'Edit Profile'}</span>
              </button>
            </div>
          </header>

          <section className="employee-profile-summary">
            <div className="employee-profile-identity">
              <div className={`employee-big-avatar ${profilePhotoSrc ? 'has-photo' : ''}`}>
                {profilePhotoSrc ? (
                  <img src={profilePhotoSrc} alt={`${profileDisplayName} profile`} className="employee-big-avatar-image" />
                ) : (
                  `${userInitial}${userInitial}`
                )}
              </div>
              <div>
                <strong>{profileDisplayName}</strong>
                <p>{personalProfile.employee?.role ?? employmentProfile.employmentInfo?.designation ?? 'Employee'}</p>
                <div className="profile-inline-tags">
                  <span className="status-pill status-active">Active</span>
                  <span className="status-pill status-blue">{employmentProfile.employmentInfo?.employeeId ?? 'EMP'}</span>
                  <span className="status-pill status-violet">{employmentProfile.employmentInfo?.employmentType ?? 'Full-Time'}</span>
                </div>
              </div>
            </div>
            <div className="profile-metrics">
              {profileStats.map(([value, label]) => (
                <div key={label}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </section>

          <div ref={profileFormRef}>
          <section className="employee-profile-grid">
            <article className="company-card">
              <div className="company-card-head">
                <strong>Employment Details</strong>
              </div>
              <div className="profile-info-grid">
                {employmentDetails.map(([label, value, key]) => (
                  <div key={label}>
                    <span>{label}</span>
                    {isProfileEditing ? (
                      <input
                        name={key}
                        className="profile-edit-input"
                        type="text"
                        defaultValue={value}
                      />
                    ) : (
                      <strong>{value}</strong>
                    )}
                  </div>
                ))}
              </div>
            </article>

            <article className="company-card">
              <div className="company-card-head">
                <strong>Reporting Manager</strong>
              </div>
              <div className="manager-card">
                <div className="company-avatar-chip">S</div>
                <div>
                  <strong>{reportingManager.name}</strong>
                  <span>{reportingManager.role}</span>
                  <small>{reportingManager.availability}</small>
                </div>
              </div>
              <div className="profile-contact-stack">
                <span>{reportingManager.name}</span>
                <span>{reportingManager.phoneDisplay}</span>
                <a
                  className="company-action-btn"
                  href={`https://wa.me/${reportingManager.phoneValue}?text=${encodeURIComponent(reportingManager.message)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Send Message
                </a>
              </div>
            </article>

            <article className="company-card">
              <div className="company-card-head">
                <strong>Personal Information</strong>
              </div>
              <div className="profile-info-grid">
                {personalInfo.map(([label, value, key, extraClass]) => (
                  <div key={label} className={extraClass || ''}>
                    <span>{label}</span>
                    {isProfileEditing ? (
                      key === 'address' ? (
                        <textarea
                          name={key}
                          className="profile-edit-input profile-edit-textarea"
                          rows="3"
                          defaultValue={value}
                        />
                      ) : (
                        <input
                          name={key}
                          className="profile-edit-input"
                          type="text"
                          defaultValue={value}
                        />
                      )
                    ) : (
                      <strong>{value}</strong>
                    )}
                  </div>
                ))}
              </div>
            </article>

            <article className="company-card">
              <div className="company-card-head">
                <strong>Recent Activity</strong>
                {canToggleActivities ? (
                  <button
                    type="button"
                    className="assets-inline-link"
                    onClick={() => setShowAllActivities((current) => !current)}
                  >
                    {showAllActivities
                      ? activityCardConfig.collapseLabel ?? 'Show less'
                      : activityCardConfig.linkLabel ?? 'View all'}
                  </button>
                ) : null}
              </div>
              <div className="profile-activity-list">
                {visibleActivities.map((item) => (
                  <div key={item}>
                    <i></i>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </article>
          </section>
          </div>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetsSections() {
  return [
    ['Main', [['Dashboard', 'employee-dashboard', 'dashboard'], ['Profile', 'employee-profile', 'profile']]],
    ['Workforce', [['Attendance', 'employee-attendance', 'attendance'], ['Calendar', 'employee-calendar', 'calendar'], ['Leave', 'employee-leave', 'leave'], ['Time Sheet', 'employee-time-sheet', 'attendance'], ['Payroll', 'employee-payroll', 'payroll']]],
    ['Growth', [['Appraisals', 'employee-appraisals', 'calendar', '3'], ['Training', 'employee-training', 'leave', '2']]],
    ['Company', [['Announcements', 'employee-announcements', 'help', '5'], ['Assets', 'employee-assets', 'assets'], ['Help Desk', 'employee-help-desk', 'help', '1'], ['Team', 'employee-team', 'profile']]],
  ]
}

function EmployeeAssetsSidebar({ activeView, setView }) {
  const sections = _employeeAssetsSections()
  const sidebarRef = l.useRef(null)

  l.useLayoutEffect(() => {
    if (sidebarRef.current) {
      sidebarRef.current.scrollTop = 0
    }
  }, [activeView])

  return (
    <aside ref={sidebarRef} className="assets-sidebar">
      <div className="assets-sidebar-brand">
        <div className="brand-mark assets-brand-mark">H</div>
        <strong className="assets-brand-wordmark">HRMS</strong>
      </div>
      <div className="assets-nav">
        {sections.map(([title, links]) => (
          <div className="assets-nav-section" key={title}>
            <span className="assets-nav-title">{title}</span>
            {links.map(([label, view, icon, badge]) => (
              <button
                type="button"
                key={label}
                className={`assets-nav-item ${badge ? 'with-badge' : ''} ${view === activeView ? 'active' : ''}`}
                onClick={() => setView(view)}
              >
                <span className="assets-nav-icon">{_assetsSidebarIcon(icon)}</span>
                <span className="assets-nav-label">{label}</span>
                {badge ? <span className="assets-nav-badge">{badge}</span> : null}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="assets-sidebar-footer">
        <button type="button" className="assets-sidebar-user" aria-label="Open profile" onClick={() => setView('employee-profile')}>
          <span className="assets-sidebar-user-avatar">{userInitial}</span>
          <span className="assets-sidebar-user-copy">
            <strong>{displayName}</strong>
            <small>Data Analyst</small>
          </span>
        </button>
        <button type="button" className="assets-sidebar-logout" onClick={v}>
          Logout
        </button>
      </div>
    </aside>
  )
}

function _employeeAttendanceFigmaPage() {
  const attendanceConfig = employeeAttendanceData
  const employeeCard = attendanceConfig.employee ?? {}
  const attendanceSummary = {
    ...(attendanceConfig.summary ?? {}),
    ...(mockAppState.employee?.attendance?.summary ?? {}),
  }
  const detailedAttendance = Array.isArray(attendanceConfig.attendance) ? attendanceConfig.attendance : []
  const calendarDays = Array.isArray(attendanceConfig.calendarDays) ? attendanceConfig.calendarDays : []
  
  const [currentDate, setCurrentDate] = l.useState(() => new Date(2026, 4, 22))
  const [activeView, setActiveView] = l.useState('Month')
  const [selectedCalendarDay, setSelectedCalendarDay] = l.useState(
    () => calendarDays.find((day) => day.status === 'selected-present') ?? calendarDays.find((day) => day.fullDate) ?? null,
  )
  
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const currentMonth = monthNames[currentDate.getMonth()]
  const currentYear = currentDate.getFullYear()
  const monthLabel = `${currentMonth} ${currentYear}`
  
  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }
  
  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }
  
  const handleViewSwitch = (view) => {
    setActiveView(view)
    if (view === 'Today') {
      setCurrentDate(new Date(2026, 4, 22))
      const todayDay = calendarDays.find((day) => day.day === 22)
      if (todayDay) setSelectedCalendarDay(todayDay)
    }
  }
  
  const baseAttendanceLog = detailedAttendance.map((item) => ({
    ...item,
    remarks: item.remarks ?? (item.location && item.location !== 'Office' ? item.location : '-'),
  }))
  const liveRecentAttendance = Array.isArray(mockAppState.employee?.attendance?.recentAttendance)
    ? mockAppState.employee.attendance.recentAttendance
    : mockAppState.employee?.attendance?.recentAttendance ?? []
  const normalizedLiveAttendance = liveRecentAttendance.map((item) => ({
    date: item.date,
    day: item.day ?? 'Today',
    checkIn: item.checkIn ?? '--',
    checkOut: item.checkOut ?? '--',
    duration: item.duration ?? '--',
    status: item.status ?? (item.checkOut === '--' ? 'Present' : 'On Time'),
    location: item.location ?? '-',
    remarks: item.remarks ?? (item.location && item.location !== 'Office' ? item.location : '-'),
  }))
  const attendanceLog = [...normalizedLiveAttendance, ...baseAttendanceLog].reduce((rows, item) => {
    if (!item?.date) return rows
    if (rows.some((row) => row.date === item.date)) return rows
    rows.push(item)
    return rows
  }, []).slice(0, 3)
  
  const todayStatus = {
    label: 'Present',
    login: selectedCalendarDay?.login ?? calendarDays.find(d => d.day === 22)?.login ?? '--',
    logout: selectedCalendarDay?.logout ?? calendarDays.find(d => d.day === 22)?.logout ?? '--',
    totalHours: selectedCalendarDay?.totalHours ?? calendarDays.find(d => d.day === 22)?.totalHours ?? '--',
  }
  
  const selectedDayDetails = selectedCalendarDay
    ? selectedCalendarDay
    : calendarDays.find(d => d.day === 22) ?? {
        dayName: 'Wednesday',
        fullDate: 'May 22, 2026',
        login: '--',
        logout: '--',
        totalHours: '--',
        statusLabel: 'Present',
        remarks: 'No remarks available.',
      }
  
  const todayStatusTone = 'present'
  const dayStatusTone = String(selectedDayDetails.statusLabel ?? 'present').toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="employee-page assets-page attendance-figma-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-attendance" setView={_setView} />
        <main className="employee-main assets-main attendance-figma-main">
          <header className="attendance-figma-topbar">
            <div className="attendance-figma-topbar-copy">
              <h1>{attendanceConfig.header?.title ?? 'Attendance'}</h1>
            </div>
            <div className="attendance-figma-topbar-actions">
              <button type="button" className="attendance-range-btn">
                <span className="attendance-btn-icon calendar"></span>
                {`${currentMonth} 01 - ${currentMonth} ${new Date(currentYear, currentDate.getMonth() + 1, 0).getDate()}, ${currentYear}`}
                <span className="attendance-btn-caret"></span>
              </button>
              <button type="button" className="attendance-alert-btn" aria-label="Notifications">
                <span></span>
              </button>
              <button type="button" className="attendance-user-chip" aria-label="Profile">
                <span>{employeeCard.avatar ?? userInitial}</span>
              </button>
            </div>
          </header>

          <section className="attendance-figma-summary">
            <article className="attendance-figma-card attendance-figma-status-card">
              <div className="attendance-figma-status-head">
                <span>TODAY'S STATUS</span>
                <em className={todayStatusTone}>{todayStatus.label}</em>
              </div>
              <div className="attendance-figma-status-grid">
                <div><span>Login Time</span><strong>{todayStatus.login}</strong></div>
                <div><span>Logout Time</span><strong>{todayStatus.logout}</strong></div>
                <div><span>Total Hours</span><strong className="hours">{todayStatus.totalHours}</strong></div>
              </div>
              <button type="button" className="attendance-mark-btn" onClick={() => _applyEmployeeMockAction('mark-attendance')}>Mark Attendance</button>
            </article>

            {(attendanceConfig.summaryCards ?? []).map(({ label, summaryKey, tone }) => (
              <article className="attendance-figma-card attendance-figma-metric-card" key={label}>
                <div className={`attendance-figma-metric-icon ${tone}`}>
                  <span></span>
                </div>
                <div className="attendance-figma-metric-copy">
                  <strong>{attendanceSummary[summaryKey] ?? '--'}</strong>
                  <span>{label}</span>
                </div>
              </article>
            ))}
          </section>

          {(activeView === 'Today' || activeView === 'Month') && (
            <section className="attendance-figma-layout">
              <article className="attendance-figma-card attendance-figma-calendar-card">
                <div className="attendance-figma-card-head">
                  <div className="attendance-month-nav">
                    <strong>{monthLabel}</strong>
                    <div className="attendance-month-arrows">
                      <button type="button" aria-label="Previous month" onClick={handlePreviousMonth}>&lt;</button>
                      <button type="button" aria-label="Next month" onClick={handleNextMonth}>&gt;</button>
                    </div>
                  </div>
                  <div className="attendance-view-switches">
                    {(attendanceConfig.header?.viewSwitches ?? []).map((view) => (
                      <button
                        type="button"
                        key={view}
                        className={activeView === view ? 'active' : ''}
                        onClick={() => handleViewSwitch(view)}
                      >
                        {view}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="attendance-weekdays">
                  {(attendanceConfig.calendarWeekdays ?? []).map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                <div className="attendance-figma-calendar-grid">
                  {calendarDays.map((calendarDay) => (
                    <button
                      type="button"
                      key={`${calendarDay.day ?? 'blank'}-${calendarDay.status}`}
                      className={`attendance-figma-day ${selectedCalendarDay?.fullDate === calendarDay.fullDate && calendarDay.day !== null ? 'selected-present' : calendarDay.status}`}
                      disabled={calendarDay.day === null}
                      onClick={() => setSelectedCalendarDay(calendarDay.fullDate ? calendarDay : selectedCalendarDay)}
                    >
                      <span className="attendance-figma-day-number">{calendarDay.day}</span>
                      {calendarDay.day !== null && calendarDay.status !== 'muted' ? <i></i> : null}
                    </button>
                  ))}
                </div>
              </article>

              <aside className="attendance-figma-card attendance-figma-day-details">
                <div className="attendance-figma-side-label">DAY DETAILS</div>
                <div className="attendance-figma-day-date">
                  <span>{selectedDayDetails.dayName}</span>
                  <strong>{selectedDayDetails.fullDate}</strong>
                </div>
                <div className="attendance-figma-day-list">
                  {(attendanceConfig.dayDetailFields ?? []).map(({ label, key }) => (
                    <div key={label} className={label === 'Remarks' ? 'attendance-figma-remarks-row' : ''}>
                      <span className="attendance-detail-label"><i className={`attendance-detail-icon ${key}`}></i>{label}</span>
                      <strong className={label === 'Status' ? `status ${dayStatusTone}` : label === 'Remarks' ? 'attendance-figma-remarks-box' : ''}>{selectedDayDetails[key]}</strong>
                    </div>
                  ))}
                </div>
              </aside>
            </section>
          )}

          {activeView === 'List' && (
            <section className="attendance-figma-card attendance-figma-log-card" style={{ gridColumn: '1 / -1', marginTop: '20px' }}>
              <div className="attendance-figma-card-head attendance-log-head">
                <strong>Attendance Log</strong>
                <div className="attendance-log-actions">
                  {(attendanceConfig.attendanceLogActions ?? []).map((action) => (
                    <button type="button" key={action}>
                      <span className={`attendance-btn-icon ${action.toLowerCase()}`}></span>
                      {action}
                    </button>
                  ))}
                </div>
                <div className="attendance-view-switches" style={{ marginLeft: 'auto' }}>
                  {(attendanceConfig.header?.viewSwitches ?? []).map((view) => (
                    <button
                      type="button"
                      key={view}
                      className={activeView === view ? 'active' : ''}
                      onClick={() => handleViewSwitch(view)}
                    >
                      {view}
                    </button>
                  ))}
                </div>
              </div>

              <div className="attendance-figma-table">
                <div className="attendance-figma-table-row header">
                  {(attendanceConfig.attendanceLogColumns ?? []).map((column) => (
                    <span key={column}>{column}</span>
                  ))}
                </div>
                {attendanceLog.map((item) => (
                  <div className="attendance-figma-table-row" key={item.date}>
                    <strong>{item.date}</strong>
                    <span>{item.checkIn}</span>
                    <span>{item.checkOut}</span>
                    <span>{item.duration}</span>
                    <span><em className={`attendance-log-status ${String(item.status ?? 'present').toLowerCase().replace(/\s+/g, '-')}`}>{item.status ?? 'Present'}</em></span>
                    <span>{item.remarks ?? item.location ?? '-'}</span>
                    <span className="attendance-log-link" aria-label="More actions">
                      <i></i>
                      <i></i>
                      <i></i>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(activeView === 'Today' || activeView === 'Month') && (
            <section className="attendance-figma-card attendance-figma-log-card">
              <div className="attendance-figma-card-head attendance-log-head">
                <strong>Attendance Log</strong>
                <div className="attendance-log-actions">
                  {(attendanceConfig.attendanceLogActions ?? []).map((action) => (
                    <button type="button" key={action}>
                      <span className={`attendance-btn-icon ${action.toLowerCase()}`}></span>
                      {action}
                    </button>
                  ))}
                </div>
              </div>

              <div className="attendance-figma-table">
                <div className="attendance-figma-table-row header">
                  {(attendanceConfig.attendanceLogColumns ?? []).map((column) => (
                    <span key={column}>{column}</span>
                  ))}
                </div>
                {attendanceLog.map((item) => (
                  <div className="attendance-figma-table-row" key={item.date}>
                    <strong>{item.date}</strong>
                    <span>{item.checkIn}</span>
                    <span>{item.checkOut}</span>
                    <span>{item.duration}</span>
                    <span><em className={`attendance-log-status ${String(item.status ?? 'present').toLowerCase().replace(/\s+/g, '-')}`}>{item.status ?? 'Present'}</em></span>
                    <span>{item.remarks ?? item.location ?? '-'}</span>
                    <span className="attendance-log-link" aria-label="More actions">
                      <i></i>
                      <i></i>
                      <i></i>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

function _employeeSharedLegacyPage(activeView, content) {
  return (
    <div className="employee-page assets-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView={activeView} setView={_setView} />
        <main className="employee-main assets-main embedded-legacy-main">
          <div className="embedded-legacy-page">{content}</div>
        </main>
      </div>
    </div>
  )
}

function _employeeAttendanceSharedPage() {
  return _employeeSharedLegacyPage('employee-attendance', Oe())
}

function _employeeCalendarSharedPage() {
  const legendItems = [
    ['Meetings', 'meeting'],
    ['Holidays', 'holiday'],
    ['Leaves', 'leave'],
    ['Attendance', 'attendance'],
  ]
  const weekDays = [
    {
      name: 'Mon',
      date: 13,
      label: 'All Day',
      events: [
        ['8:00 AM', 'Sprint Planning', '8 participants', 'meeting'],
        ['11:00 AM', 'Finish Wireframes', '', 'task'],
      ],
    },
    {
      name: 'Tue',
      date: 14,
      events: [
        ['9:00 AM', 'Team Standup', '7 participants', 'meeting'],
        ['1:00 PM', 'Client Call', '3 participants', 'meeting'],
      ],
    },
    {
      name: 'Wed',
      date: 15,
      active: !0,
      events: [
        ['All Day', 'Buddha Purnima', '', 'holiday'],
        ['9:00 AM', '1:1 with Manager', '2 participants', 'meeting'],
        ['10:00 AM', 'Attendance', '', 'attendance'],
        ['1:30 PM', 'HR Sync', '4 participants', 'meeting'],
        ['3:00 PM', 'Q2 Review', '10 participants', 'meeting'],
      ],
    },
    {
      name: 'Thu',
      date: 16,
      events: [
        ['10:00 AM', 'Product Sync', '5 participants', 'meeting'],
        ['2:30 PM', 'Update Docs', '', 'task'],
      ],
    },
    {
      name: 'Fri',
      date: 17,
      events: [
        ['All Day', 'Sarah on Leave', '', 'leave'],
        ['9:30 AM', 'Design Review', '4 participants', 'meeting'],
        ['3:00 PM', 'Retro', '6 participants', 'meeting'],
      ],
    },
    { name: 'Sat', date: 18, events: [] },
    { name: 'Sun', date: 19, muted: !0, events: [] },
  ]
  const agendaItems = [
    ['1:1 with Manager', '9:00 AM - 9:45 AM', '2 participants', 'Meeting'],
    ['HR Sync', '1:30 PM - 2:00 PM', '4 participants', 'Meeting'],
    ['Q2 Review', '3:00 PM - 4:30 PM', '10 participants', 'Meeting'],
  ]
  const monthDays = [
    ['S'], ['M'], ['T'], ['W'], ['T'], ['F'], ['S'],
    [' ', 'muted'], [' ', 'muted'], [' ', 'muted'], [1], [2], [3], [4],
    [5, 'muted'], [6], [7], [8], [9], [10], [11],
    [12], [13], [14], [15, 'active'], [16], [17], [18, 'muted'],
    [19, 'muted'], [20], [21], [22], [23], [24], [25],
    [26], [27], [28], [29], [30], [31], [' ', 'muted'],
  ]

  return (
    <div className="employee-page assets-page calendar-figma-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-calendar" setView={_setView} />
        <main className="employee-main assets-main calendar-figma-main">
          <header className="calendar-figma-topbar">
            <div className="calendar-figma-head">
              <h1>Calendar</h1>
              <div className="calendar-figma-mode-tabs">
                <button type="button">Day</button>
                <button type="button" className="active">Week</button>
                <button type="button">Month</button>
              </div>
              <div className="calendar-figma-legend">
                {legendItems.map(([label, tone]) => (
                  <span key={label}><i className={tone}></i>{label}</span>
                ))}
              </div>
            </div>
            <div className="calendar-figma-actions">
              <button type="button" className="calendar-figma-range-btn">May 12 - May 18, 2024</button>
              <button type="button" className="calendar-figma-nav-btn" aria-label="Previous week">&lt;</button>
              <button type="button" className="calendar-figma-nav-btn" aria-label="Next week">&gt;</button>
              <button type="button" className="calendar-figma-today-btn">Today</button>
              <button type="button" className="calendar-figma-filter-btn">Filters</button>
              <button type="button" className="calendar-figma-bell-btn" aria-label="Notifications"><span></span></button>
              <button type="button" className="calendar-figma-user-chip" aria-label="Profile">
                <span>{userInitial}</span>
              </button>
            </div>
          </header>

          <section className="calendar-figma-layout">
            <article className="calendar-figma-board-card">
              <div className="calendar-figma-board">
                <div className="calendar-figma-times">
                  <span>All Day</span>
                  <span>8 AM</span>
                  <span>9 AM</span>
                  <span>10 AM</span>
                  <span>11 AM</span>
                  <span>12 PM</span>
                  <span>1 PM</span>
                  <span>2 PM</span>
                  <span>3 PM</span>
                  <span>4 PM</span>
                </div>

                <div className="calendar-figma-week">
                  {weekDays.map(({ name, date, label, events, active, muted }) => (
                    <div className={`calendar-figma-day-column ${active ? 'active' : ''} ${muted ? 'muted' : ''}`} key={`${name}-${date}`}>
                      <div className="calendar-figma-day-header">
                        <span>{name}</span>
                        <strong>{date}</strong>
                      </div>
                      <div className="calendar-figma-day-body">
                        {label ? <div className="calendar-figma-all-day">{label}</div> : <div className="calendar-figma-all-day empty"></div>}
                        {events.map(([time, title, meta, tone], index) => (
                          <article className={`calendar-figma-event ${tone}`} key={`${title}-${index}`}>
                            <small>{time}</small>
                            <strong>{title}</strong>
                            {meta ? <span>{meta}</span> : null}
                          </article>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <aside className="calendar-figma-side">
              <article className="calendar-figma-mini-card">
                <div className="calendar-figma-mini-head">
                  <strong>May 2024</strong>
                  <div className="calendar-figma-mini-nav">
                    <button type="button" aria-label="Previous month">&lt;</button>
                    <button type="button" aria-label="Next month">&gt;</button>
                  </div>
                </div>
                <div className="calendar-figma-mini-grid">
                  {monthDays.map(([value, state], index) => (
                    <span key={`${value}-${index}`} className={state || ''}>{value}</span>
                  ))}
                </div>
              </article>

              <article className="calendar-figma-agenda-card">
                <div className="calendar-figma-agenda-head">
                  <div>
                    <strong>Wednesday, May 15</strong>
                    <p>3 events scheduled</p>
                  </div>
                  <span>Today</span>
                </div>

                <div className="calendar-figma-agenda-list">
                  {agendaItems.map(([title, time, meta, type]) => (
                    <article className="calendar-figma-agenda-item" key={title}>
                      <div className="calendar-figma-agenda-row">
                        <strong>{title}</strong>
                        <em>{type}</em>
                      </div>
                      <span>{time}</span>
                      <small>{meta}</small>
                    </article>
                  ))}
                </div>

                <div className="calendar-figma-agenda-meta">
                  <div><span>Leave Status</span><strong>No Leave</strong></div>
                  <div><span>Attendance</span><strong className="present">Present</strong></div>
                  <div><span>Holiday</span><strong>Buddha Purnima</strong></div>
                  <div><span>Notes</span><strong>Busy day. Sync with manager and all-hands.</strong></div>
                </div>

                <button type="button" className="calendar-figma-add-btn">+ Add New Event</button>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeLeaveSharedPage() {
  const leaveState = mockAppState.employee?.leave ?? { leaveBalance: [], leaveRequests: [], weeklySchedule: [], viewConfig: {} }
  const leaveBalance = leaveState.leaveBalance ?? []
  const leaveRequests = leaveState.leaveRequests ?? []
  const viewConfig = leaveState.viewConfig ?? {}
  const weekDays = Array.isArray(viewConfig.weekDays) ? viewConfig.weekDays : []
  const categoryRows = Array.isArray(viewConfig.boardRows) ? viewConfig.boardRows : []
  const legendItems = Array.isArray(viewConfig.legend) ? viewConfig.legend : []
  const topbarConfig = viewConfig.topbar ?? {}
  const gridLabels = viewConfig.gridLabels ?? {}
  const upcomingConfig = viewConfig.upcomingLeaves ?? {}
  const formConfig = viewConfig.applyForm ?? {}
  const boardTabs = Array.isArray(viewConfig.boardTabs) ? viewConfig.boardTabs : []
  const upcomingLeaves = leaveRequests.slice(0, upcomingConfig.limit ?? 3)
  const formDefaults = formConfig.defaults ?? {}
  const defaultLeaveType = formDefaults.leaveType ?? ''
  const statCards = (Array.isArray(viewConfig.stats) ? viewConfig.stats : []).map((card) => {
    if (card.key === 'leaveDays') {
      return {
        ...card,
        value: `${leaveRequests.reduce((sum, item) => sum + (item.days || 0), 0)} ${card.valueSuffix ?? 'Days'}`,
      }
    }
    if (card.key === 'compOff') {
      return {
        ...card,
        value: `${leaveBalance.find((item) => item.leaveType === 'Comp-Off')?.balance ?? 1} ${card.valueSuffix ?? 'Day'}`,
      }
    }
    return card
  })

  const handleApplyLeave = (event) => {
    event.preventDefault()
    _setView('employee-apply-leave')
  }

  return (
    <div className="employee-page assets-page leave-figma-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-leave" setView={_setView} />
        <main className="employee-main assets-main leave-figma-main">
          <header className="leave-figma-topbar">
            <div className="leave-figma-head">
              <div>
                <h1>{viewConfig.title ?? 'Leave Management'}</h1>
                <p>{viewConfig.subtitle ?? 'Manage your leaves, tasks and overtime for the week'}</p>
              </div>
            </div>
            <div className="leave-figma-actions">
              <button
                type="button"
                className="leave-figma-manager-btn"
                aria-label={topbarConfig.managerAriaLabel ?? 'Open manager view'}
                title={topbarConfig.managerTitle ?? 'Manager View'}
                onClick={() => _setView('employee-leave-approvals')}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="9" cy="8" r="2.75" stroke="currentColor" strokeWidth="1.8" />
                  <circle cx="16.5" cy="9" r="2.25" stroke="currentColor" strokeWidth="1.8" opacity="0.8" />
                  <path d="M4.5 17.25c.42-2.62 2.3-4.25 4.5-4.25 2.2 0 4.08 1.63 4.5 4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M13.25 17.25c.28-1.86 1.54-3.04 3.25-3.04 1.46 0 2.66.88 3.12 2.34" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
                </svg>
              </button>
              <button type="button" className="leave-figma-nav-btn" aria-label={topbarConfig.previousAriaLabel ?? 'Previous week'}>&lt;</button>
              <button type="button" className="leave-figma-range-btn">{viewConfig.rangeLabel ?? 'May 12 - May 18, 2024'}</button>
              <button type="button" className="leave-figma-nav-btn" aria-label={topbarConfig.nextAriaLabel ?? 'Next week'}>&gt;</button>
              <button
                type="button"
                className="leave-figma-portal-btn"
                onClick={() => _setView('employee-leave-dashboard')}
              >
                {topbarConfig.portalLabel ?? 'Portal'}
              </button>
              <button type="button" className="leave-figma-today-btn">{topbarConfig.todayLabel ?? 'Today'}</button>
              <button type="button" className="leave-figma-bell-btn" aria-label={topbarConfig.notificationsAriaLabel ?? 'Notifications'}><span></span></button>
              <button type="button" className="leave-figma-user-chip" aria-label={topbarConfig.profileAriaLabel ?? 'Profile'}>
                <span>{userInitial}</span>
              </button>
            </div>
          </header>

          <section className="leave-figma-layout">
              <article className="leave-figma-board-card">
                <div className="leave-figma-board-head">
                  <div>
                    {boardTabs.length ? (
                      <div className="leave-figma-tab-strip" aria-label="Leave sections">
                        {boardTabs.map((tab) => (
                          <button
                            type="button"
                            key={tab.label}
                            className={tab.active ? 'active' : ''}
                            onClick={() => tab.view ? _setView(tab.view) : undefined}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <>
                        <strong>{viewConfig.boardTitle ?? 'Week View'}</strong>
                        <p>{viewConfig.boardSubtitle ?? 'Time Sheet'}</p>
                      </>
                    )}
                  </div>
                  <button type="button" className="leave-figma-filter-btn">{viewConfig.filterLabel ?? 'Filters'}</button>
                </div>

                <div className="leave-figma-board">
                  <div className="leave-figma-grid-head">
                  <span className="category-label">{gridLabels.category ?? 'Category'}</span>
                    <div className="leave-figma-days">
                    {weekDays.map(({ day, date, active, muted }) => (
                      <div className={`leave-figma-day-head ${active ? 'active' : ''} ${muted ? 'muted' : ''}`} key={`${day}-${date}`}>
                        <span>{day}</span>
                        <strong>{date}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="leave-figma-grid-body">
                  {categoryRows.map(({ label, tone, items = [] }) => (
                    <div className="leave-figma-row" key={label}>
                      <div className={`leave-figma-row-label ${tone}`}>{label}</div>
                      <div className="leave-figma-row-track">
                        {weekDays.map((_, index) => (
                          <div className="leave-figma-cell" key={`${label}-${index}`}>
                            {items
                              .filter((item) => item.day === index)
                              .map((item) => (
                                <article className={`leave-figma-pill ${tone} ${item.size || ''}`} key={`${label}-${item.title}-${index}`}>
                                  <strong>{item.title}</strong>
                                  {item.note ? <span>{item.note}</span> : null}
                                </article>
                              ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="leave-figma-legend">
                  {legendItems.map(({ label, tone }) => (
                    <span key={label}><i className={tone}></i>{label}</span>
                  ))}
                </div>
              </div>

              <div className="leave-figma-stats">
                {statCards.map(({ label, value, note, tone, icon }) => (
                  <article className={`leave-figma-stat-card ${tone}`} key={label}>
                    <span className="leave-figma-stat-icon">{icon}</span>
                    <div>
                      <strong>{value}</strong>
                      <span>{label}</span>
                      <small>{note}</small>
                    </div>
                  </article>
                ))}
              </div>
            </article>

            <aside className="leave-figma-side">
              <article className="leave-figma-side-card">
                <div className="leave-figma-side-head">
                  <strong>{viewConfig.sideLabels?.balance ?? 'Leave Balance'}</strong>
                  <span>{viewConfig.sideLabels?.balancePeriod ?? 'FY 2024'}</span>
                </div>
                <div className="leave-figma-balance-list">
                  {leaveBalance.map(({ leaveType, balance, total, color }) => (
                    <div className="leave-figma-balance-item" key={leaveType}>
                      <div className="leave-figma-balance-copy">
                        <span>{leaveType}</span>
                        <strong>{balance} / {total}</strong>
                      </div>
                      <div className="leave-figma-balance-track">
                        <i className={color} style={{ width: `${(balance / total) * 100}%` }}></i>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="leave-figma-side-card">
                <div className="leave-figma-side-head">
                  <strong>{viewConfig.sideLabels?.apply ?? 'Apply Leave'}</strong>
                </div>
                <form className="leave-figma-form" onSubmit={handleApplyLeave}>
                  <label>
                    <span>{formConfig.labels?.leaveType ?? 'Leave Type'}</span>
                    <select name="leaveType" defaultValue={defaultLeaveType}>
                      <option value="" disabled>{formConfig.placeholders?.leaveType ?? 'Select leave type'}</option>
                      {leaveBalance.map(({ leaveType }) => (
                        <option key={leaveType} value={leaveType}>{leaveType}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>{formConfig.labels?.fromDate ?? 'From Date'}</span>
                    <input name="fromDate" type="date" defaultValue={formDefaults.fromDate ?? '2024-05-15'} />
                  </label>
                  <label>
                    <span>{formConfig.labels?.toDate ?? 'To Date'}</span>
                    <input name="toDate" type="date" defaultValue={formDefaults.toDate ?? '2024-05-16'} />
                  </label>
                  <label>
                    <span>{formConfig.labels?.reason ?? 'Reason'}</span>
                    <textarea
                      name="reason"
                      rows={formConfig.reasonRows ?? 4}
                      placeholder={formConfig.placeholders?.reason ?? 'Enter reason for leave...'}
                      defaultValue={formDefaults.reason ?? ''}
                    ></textarea>
                  </label>
                  <button type="submit" className="leave-figma-submit-btn">{formConfig.submitLabel ?? 'Apply Leave'}</button>
                </form>
              </article>

              <article className="leave-figma-side-card">
                <div className="leave-figma-side-head">
                  <strong>{viewConfig.sideLabels?.upcoming ?? 'Upcoming Leaves'}</strong>
                  <button type="button">{upcomingConfig.viewAllLabel ?? 'View All'}</button>
                </div>
                <div className="leave-figma-upcoming-list">
                  {upcomingLeaves.map(({ id, type, fromDate, toDate, days, status }) => (
                    <article className="leave-figma-upcoming-item" key={id}>
                      <div className="leave-figma-upcoming-row">
                        <strong>{type}</strong>
                        <span className={status.toLowerCase()}>{status}</span>
                      </div>
                      <small>{fromDate} - {toDate}</small>
                      <em>{days} {days === 1 ? (upcomingConfig.dayLabel ?? 'Day') : (upcomingConfig.daysLabel ?? 'Days')}</em>
                    </article>
                  ))}
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function EmployeeMyLeaveRequestsPage({ displayName, mockAppState, setView }) {
  const dashboardData = injectDisplayName(employeeDashboardData, displayName)
  const leaveState = mockAppState.employee?.leave ?? { leaveBalance: [], leaveRequests: [], viewConfig: {} }
  const requests = leaveState.leaveRequests ?? []
  const requestsConfig = leaveState.viewConfig?.myLeaveRequests ?? {}
  const initialStatusFilter = requestsConfig.filters?.statusOptions?.[0] ?? 'All Status'
  const initialTypeFilter = requestsConfig.filters?.leaveTypeDefault ?? 'All Types'
  const [statusFilter, setStatusFilter] = l.useState(initialStatusFilter)
  const [typeFilter, setTypeFilter] = l.useState(initialTypeFilter)
  const [currentPage, setCurrentPage] = l.useState(1)
  const [selectedRequestId, setSelectedRequestId] = l.useState(requests[0]?.id ?? null)

  const sidebarIcon = (kind) => {
    if (kind === 'dashboard') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.7" /><path d="M10 10 13.4 6.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><circle cx="10" cy="10" r="1.2" fill="currentColor" /></svg>
    if (kind === 'apply') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="3.8" width="12" height="12.4" rx="2.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 7v6M7 10h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'requests') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 5.2h9.6M5.2 10h9.6M5.2 14.8h5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="4.2" cy="5.2" r=".9" fill="currentColor" /><circle cx="4.2" cy="10" r=".9" fill="currentColor" /><circle cx="4.2" cy="14.8" r=".9" fill="currentColor" /></svg>
    if (kind === 'calendar') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3.6" y="4.8" width="12.8" height="11.6" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 3.7v2.4M13.5 3.7v2.4M3.8 8h12.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'balance') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 4.8h7.9a1 1 0 0 1 1 1v9.4l-2.5-1.5-2.1 1.5-2.1-1.5-2.2 1.5V5.8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    if (kind === 'timesheet') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 6.8v3.6l2.3 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    if (kind === 'help') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.4 14.6v-4.2a4.6 4.6 0 1 1 9.2 0v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="3.8" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /><rect x="13.6" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /></svg>
    return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 13v-.1M8.3 7.8a2 2 0 1 1 3.2 1.6c-.8.6-1.3 1.1-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  }

  const navIconByLabel = {
    'Leave Dashboard': 'dashboard',
    'Apply Leave': 'apply',
    'My Leave Requests': 'requests',
    'Leave Calendar': 'calendar',
    'Leave Balance': 'balance',
    'Leave Policies': 'policy',
    Timesheet: 'timesheet',
    'Help Desk': 'help',
    FAQ: 'faq',
  }

  const normalizeDateLabel = (value) => {
    if (!value) return '--'
    return value.replace(',', '')
  }

  const badgeTone = (status) =>
    status === 'Approved'
      ? 'approved'
      : status === 'Pending'
        ? 'pending'
        : status === 'Rejected'
          ? 'rejected'
          : 'review'

  const statusOptions = requestsConfig.filters?.statusOptions ?? ['All Status', 'Pending', 'Approved', 'Rejected']
  const leaveTypeDefault = requestsConfig.filters?.leaveTypeDefault ?? 'All Types'
  const tableColumns = requestsConfig.tableColumns ?? ['Request ID', 'Leave Type', 'From - To', 'Days', 'Applied On', 'Status', 'Manager Comment', 'Action']
  const paginationLabels = requestsConfig.pagination ?? {}
  const pageSize = Math.max(1, paginationLabels.pageSize ?? 10)
  const totalPages = Math.max(1, paginationLabels.totalPages ?? 3)

  const downloadCsv = (rows) => {
    if (typeof window === 'undefined' || !rows.length) return

    const headers = ['Request ID', 'Leave Type', 'From - To', 'Days', 'Applied On', 'Status', 'Manager Comment']
    const escapeCsvValue = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csvRows = [
      headers.join(','),
      ...rows.map((item) => [
        item.requestId,
        item.leaveType,
        item.fromTo,
        item.days,
        item.appliedOn,
        item.status,
        item.comment,
      ].map(escapeCsvValue).join(',')),
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    const datePart = new Date().toISOString().slice(0, 10)

    link.href = url
    link.download = `my-leave-requests-${datePart}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const requestRows = requests.map((request, index) => {
    const leaveTypeShort =
      request.type === 'Casual Leave'
        ? 'Casual Leave'
        : request.type === 'Sick Leave'
          ? 'Sick Leave'
          : request.type === 'Comp-Off'
            ? 'Comp-off'
            : request.type

    return {
      id: request.id ?? index + 1,
      requestId: request.requestId ?? `LR-2025-${String((request.id ?? index + 1) + 120).padStart(5, '0')}`,
      leaveType: leaveTypeShort,
      fromTo: `${normalizeDateLabel(request.fromDate)} - ${normalizeDateLabel(request.toDate)}`,
      days: request.days ?? 1,
      appliedOn: request.appliedOn ?? (index === 0 ? 'May 10' : index === 1 ? 'May 9' : index === 2 ? 'May 8' : index === 3 ? 'Apr 30' : index === 4 ? 'Apr 24' : index === 5 ? 'Apr 16' : 'Apr 9'),
      status: request.status ?? 'Pending',
      comment:
        request.managerComment ?? (
        request.status === 'Approved'
          ? '"Approved. Take care!"'
          : request.status === 'Pending'
            ? '"Under review..."'
            : request.status === 'Rejected'
              ? '"Insufficient balance..."'
              : '"Waiting..."'),
    }
  })

  const filteredRows = requestRows.filter((item) => {
    if (statusFilter !== (statusOptions[0] ?? 'All Status') && item.status !== statusFilter) return false
    if (typeFilter !== leaveTypeDefault && item.leaveType !== typeFilter) return false
    return true
  })

  const pageStartIndex = (currentPage - 1) * pageSize
  const paginatedRows = filteredRows.slice(pageStartIndex, pageStartIndex + pageSize)
  const selectedRequest = paginatedRows.find((item) => item.id === selectedRequestId) ?? paginatedRows[0] ?? null

  l.useEffect(() => {
    if (!paginatedRows.length) {
      if (selectedRequestId !== null) setSelectedRequestId(null)
      return
    }
    if (!paginatedRows.some((item) => item.id === selectedRequestId)) {
      setSelectedRequestId(paginatedRows[0].id)
    }
  }, [paginatedRows, selectedRequestId])

  l.useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, typeFilter])

  const showingStart = paginatedRows.length ? pageStartIndex + 1 : 0
  const showingEnd = paginatedRows.length ? pageStartIndex + paginatedRows.length : 0

  return (
    <div className="employee-page leave-dashboard-page">
      <div className="employee-shell leave-dashboard-shell">
        <aside className="leave-dashboard-sidebar">
          <div className="leave-dashboard-brand">
            <div className="leave-dashboard-brand-mark">H</div>
            <strong>HRMS</strong>
          </div>

          <div className="leave-dashboard-sidebar-group">
            <span>{dashboardData.sidebarTitle ?? 'Leave Management'}</span>
            {(dashboardData.sections ?? []).map(({ label, view, badge, active }) => (
              <button
                type="button"
                key={label}
                className={`leave-dashboard-sidebar-link ${(view === 'employee-my-leave-requests' || active) ? 'active' : ''}`}
                onClick={() => setView(view)}
              >
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
                {badge ? <em>{badge}</em> : null}
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.policyTitle ?? 'Team Policy'}</span>
            {(dashboardData.policyLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.supportTitle ?? 'Support'}</span>
            {(dashboardData.supportLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        </aside>

        <main className="employee-main leave-dashboard-main apply-leave-main">
          <header className="leave-dashboard-topbar apply-leave-topbar">
            <div>
              <h1>{requestsConfig.title ?? 'My Leave Requests'}</h1>
              <p>{requestsConfig.subtitle ?? 'View and track all your leave requests in one place'}</p>
            </div>
            <div className="leave-dashboard-topbar-actions">
              <button type="button" className="leave-dashboard-switcher" onClick={() => setView('employee-leave-dashboard')}>{requestsConfig.portalLabel ?? 'Employee Portal'}</button>
              <button type="button" className="leave-dashboard-alert" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-dashboard-profile">
                <span>{(displayName.trim().charAt(0) || 'S').toUpperCase()}</span>
                <strong>{displayName}</strong>
                <small>{requestsConfig.profileRole ?? 'Product Designer'}</small>
              </button>
            </div>
          </header>

          <section className="leave-requests-page">
            <article className="leave-requests-filters-card">
              <div className="manager-filter-row leave-requests-filter-row">
                <label className="manager-search-field">
                  <span>{requestsConfig.filters?.statusLabel ?? 'Status'}</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    {statusOptions.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label className="manager-search-field">
                  <span>{requestsConfig.filters?.leaveTypeLabel ?? 'Leave Type'}</span>
                  <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                    {[leaveTypeDefault, ...new Set(requestRows.map((item) => item.leaveType))].map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <button type="button" className="manager-filter-btn leave-requests-date-btn">{requestsConfig.dateRange ?? 'May 1, 2025 - May 31, 2025'}</button>
                <button type="button" className="manager-filter-btn leave-requests-export-btn" onClick={() => downloadCsv(filteredRows)} disabled={!filteredRows.length}>{requestsConfig.exportLabel ?? 'Export CSV'}</button>
              </div>
            </article>

            <article className="leave-requests-table-card">
              <div className="manager-request-table leave-requests-table">
                {tableColumns.map((label) => (
                  <div className="manager-request-header" key={label}>{label}</div>
                ))}
                {paginatedRows.map((item) => (
                  <Fragment key={item.id}>
                    <div className={`manager-request-row ${selectedRequest?.id === item.id ? 'active' : ''}`} onClick={() => setSelectedRequestId(item.id)}>
                      <div className="manager-request-cell leave-request-id-cell"><strong>{item.requestId}</strong></div>
                      <div className="manager-request-cell"><span className={`manager-table-status leave-type-badge ${badgeTone(item.status)}`}>{item.leaveType}</span></div>
                      <div className="manager-request-cell">{item.fromTo}</div>
                      <div className="manager-request-cell">{item.days}</div>
                      <div className="manager-request-cell">{item.appliedOn}</div>
                      <div className="manager-request-cell">
                        <span className={`manager-table-status ${badgeTone(item.status)}`}>{item.status}</span>
                      </div>
                      <div className="manager-request-cell leave-request-comment-cell" title={item.comment}>{item.comment}</div>
                      <div className="manager-request-actions leave-request-actions">
                        <button type="button" className="request-action more" aria-label={`View ${item.requestId}`}>◉</button>
                        <button type="button" className="request-action reject" aria-label={`Delete ${item.requestId}`}>✕</button>
                      </div>
                    </div>
                  </Fragment>
                ))}
                {!paginatedRows.length ? <div className="manager-request-empty">{requestsConfig.emptyState ?? 'No leave requests found.'}</div> : null}
              </div>
              <div className="leave-requests-table-footer">
                <span>{paginationLabels.showingPrefix ?? 'Showing'} {showingStart} to {showingEnd} of {filteredRows.length} {paginationLabels.entriesSuffix ?? 'entries'}</span>
                <div className="leave-requests-pagination">
                  <button type="button" className="leave-requests-page-btn" aria-label="Previous page" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1}>&lsaquo;</button>
                  {Array.from({ length: totalPages }, (_, index) => {
                    const pageNumber = index + 1
                    return (
                      <button
                        type="button"
                        key={pageNumber}
                        className={`leave-requests-page-btn ${currentPage === pageNumber ? 'active' : ''}`}
                        onClick={() => setCurrentPage(pageNumber)}
                      >
                        {pageNumber}
                      </button>
                    )
                  })}
                  <button type="button" className="leave-requests-page-btn" aria-label="Next page" onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} disabled={currentPage === totalPages}>&rsaquo;</button>
                </div>
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  )
}

function EmployeeLeaveCalendarPage({ displayName, mockAppState, setView }) {
  const dashboardData = injectDisplayName(employeeDashboardData, displayName)
  const leaveState = mockAppState.employee?.leave ?? { viewConfig: {} }
  const calendarConfig = leaveState.viewConfig?.leaveCalendar ?? {}
  const userInitial = (displayName.trim().charAt(0) || 'S').toUpperCase()
  const [showAllTeamMembers, setShowAllTeamMembers] = l.useState(false)

  const sidebarIcon = (kind) => {
    if (kind === 'dashboard') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.7" /><path d="M10 10 13.4 6.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><circle cx="10" cy="10" r="1.2" fill="currentColor" /></svg>
    if (kind === 'apply') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="3.8" width="12" height="12.4" rx="2.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 7v6M7 10h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'requests') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 5.2h9.6M5.2 10h9.6M5.2 14.8h5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="4.2" cy="5.2" r=".9" fill="currentColor" /><circle cx="4.2" cy="10" r=".9" fill="currentColor" /><circle cx="4.2" cy="14.8" r=".9" fill="currentColor" /></svg>
    if (kind === 'calendar') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3.6" y="4.8" width="12.8" height="11.6" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 3.7v2.4M13.5 3.7v2.4M3.8 8h12.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'balance') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 4.8h7.9a1 1 0 0 1 1 1v9.4l-2.5-1.5-2.1 1.5-2.1-1.5-2.2 1.5V5.8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    if (kind === 'timesheet') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 6.8v3.6l2.3 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    if (kind === 'help') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.4 14.6v-4.2a4.6 4.6 0 1 1 9.2 0v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="3.8" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /><rect x="13.6" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /></svg>
    return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 13v-.1M8.3 7.8a2 2 0 1 1 3.2 1.6c-.8.6-1.3 1.1-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  }

  const navIconByLabel = {
    'Leave Dashboard': 'dashboard',
    'Apply Leave': 'apply',
    'My Leave Requests': 'requests',
    'Leave Calendar': 'calendar',
    'Leave Balance': 'balance',
    'Leave Policies': 'policy',
    Timesheet: 'timesheet',
    'Help Desk': 'help',
    FAQ: 'faq',
  }

  const weekdayLabels = calendarConfig.weekdays ?? ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const dayEntries = new Map((calendarConfig.calendarDays ?? []).map((item) => [item.day, item.entries ?? []]))
  const monthGrid = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '1 (Jun)', '2', '3', '4']
  const allTeamMembers = calendarConfig.teamMembers ?? []
  const visibleTeamMembers = showAllTeamMembers ? allTeamMembers : allTeamMembers.slice(0, 5)
  const hiddenTeamMemberCount = Math.max(0, allTeamMembers.length - 5)

  const toneClass = (tone) => tone ?? 'green'

  return (
    <div className="employee-page leave-dashboard-page">
      <div className="employee-shell leave-dashboard-shell">
        <aside className="leave-dashboard-sidebar">
          <div className="leave-dashboard-brand">
            <div className="leave-dashboard-brand-mark">H</div>
            <strong>HRMS</strong>
          </div>

          <div className="leave-dashboard-sidebar-group">
            <span>{dashboardData.sidebarTitle ?? 'Leave Management'}</span>
            {(dashboardData.sections ?? []).map(({ label, view, badge, active }) => (
              <button
                type="button"
                key={label}
                className={`leave-dashboard-sidebar-link ${(view === 'employee-leave-calendar' || active) ? 'active' : ''}`}
                onClick={() => setView(view)}
              >
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
                {badge ? <em>{badge}</em> : null}
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.policyTitle ?? 'Team Policy'}</span>
            {(dashboardData.policyLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.supportTitle ?? 'Support'}</span>
            {(dashboardData.supportLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        </aside>

        <main className="employee-main leave-dashboard-main leave-calendar-main">
          <header className="leave-dashboard-topbar leave-calendar-topbar">
            <div>
              <h1>{calendarConfig.title ?? 'Leave Calendar'}</h1>
              <p>{calendarConfig.subtitle ?? 'View team leaves and team availability'}</p>
            </div>
            <div className="leave-dashboard-topbar-actions">
              <button type="button" className="leave-dashboard-switcher" onClick={() => setView('employee-leave-dashboard')}>{calendarConfig.portalLabel ?? 'Employee Portal'}</button>
              <button type="button" className="leave-dashboard-alert" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-dashboard-profile">
                <span>{userInitial}</span>
                <strong>{displayName}</strong>
                <small>{calendarConfig.profileRole ?? 'Product Designer'}</small>
              </button>
            </div>
          </header>

          <section className="leave-calendar-layout">
            <div className="leave-calendar-main-column">
            <article className="leave-calendar-board-card">
              <div className="leave-calendar-toolbar">
                <div className="leave-calendar-view-tabs">
                  {(calendarConfig.viewTabs ?? ['Month', 'Week', 'Day']).map((tab) => (
                    <button type="button" key={tab} className={tab === (calendarConfig.activeView ?? 'Month') ? 'active' : ''}>{tab}</button>
                  ))}
                </div>
                <div className="leave-calendar-month-nav">
                  <button type="button" aria-label="Previous month">&lsaquo;</button>
                  <strong>{calendarConfig.currentMonth ?? 'May 2025'}</strong>
                  <button type="button" aria-label="Next month">&rsaquo;</button>
                </div>
                <button type="button" className="leave-calendar-filter-btn">{calendarConfig.filterLabel ?? 'Filter'}</button>
              </div>

              <div className="leave-calendar-grid">
                {weekdayLabels.map((label) => (
                  <div key={label} className={`leave-calendar-weekday ${label === 'SUN' ? 'weekend' : ''}`}>{label}</div>
                ))}
                {monthGrid.map((day, index) => {
                  const entries = day ? (dayEntries.get(day) ?? []) : []
                  return (
                    <div key={`${day || 'blank'}-${index}`} className={`leave-calendar-day-cell ${!day ? 'blank' : ''}`}>
                      {day ? <span className="leave-calendar-day-number">{day}</span> : null}
                      <div className="leave-calendar-entry-list">
                        {entries.map((entry) => (
                          <span key={`${day}-${entry.name}`} className={`leave-calendar-entry ${toneClass(entry.tone)}`}>{entry.name}</span>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="leave-calendar-footer">
                <div className="leave-calendar-legend">
                  {(calendarConfig.legend ?? []).map((item) => (
                    <span key={item.label}><i className={item.tone}></i>{item.label}</span>
                  ))}
                </div>
                <div className="leave-calendar-summary">
                  {(calendarConfig.summary ?? []).map((item) => (
                    <div key={item.label}>
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div className="leave-calendar-info-banner">
                <span>i</span>
                <p>{calendarConfig.infoBanner ?? 'Click on any date to view team leave details for that day.'}</p>
              </div>
            </article>
            </div>

            <aside className="leave-calendar-sidebar-column">
              <article className="leave-calendar-side-card">
                {(calendarConfig.miniCalendars ?? []).map((mini) => (
                  <div key={mini.month} className="leave-calendar-mini-block">
                    <div className="leave-calendar-mini-head">
                      <strong>{mini.month}</strong>
                      <div className="leave-calendar-mini-nav" aria-hidden="true">
                        <button type="button">&lsaquo;</button>
                        <button type="button">&rsaquo;</button>
                      </div>
                    </div>
                    <div className="leave-calendar-mini-grid">
                      {mini.days.flat().map((value, index) => {
                        const column = index % 7
                        const isWeekdayHeader = index < 7
                        const isSunday = column === 6
                        const isMuted = !isWeekdayHeader && (value === '' || (mini.month === 'June 2025' && ['29', '30', '31'].includes(value)))
                        return (
                          <span
                            key={`${mini.month}-${index}`}
                            className={[
                              isWeekdayHeader ? 'weekday' : 'date',
                              isSunday ? 'sunday' : '',
                              value === mini.activeDay ? 'active' : '',
                              isMuted ? 'muted' : '',
                            ].filter(Boolean).join(' ')}
                          >
                            {value}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </article>

              <article className="leave-calendar-side-card">
                <div className="leave-calendar-team-head">
                  <strong>{calendarConfig.teamMembersTitle ?? 'Team Members'}</strong>
                </div>
                <label className="leave-calendar-team-search">
                  <input type="text" placeholder={calendarConfig.teamSearchPlaceholder ?? 'Search team...'} />
                </label>
                <div className="leave-calendar-team-list">
                  <label className="leave-calendar-team-member leave-calendar-team-member-all">
                    <input type="checkbox" defaultChecked={calendarConfig.allMembersChecked ?? true} />
                    <strong>{calendarConfig.allMembersLabel ?? 'All Members'}</strong>
                  </label>
                  {visibleTeamMembers.map((member) => (
                    <label key={member.name} className="leave-calendar-team-member">
                      <input type="checkbox" defaultChecked={Boolean(member.active)} />
                      <span className={`leave-calendar-team-avatar ${member.avatarTone ?? 'blue'}`}>{member.name.charAt(0)}</span>
                      <strong>{member.name}</strong>
                    </label>
                  ))}
                </div>
                {allTeamMembers.length > 5 ? (
                  <button
                    type="button"
                    className="leave-calendar-view-all-btn"
                    onClick={() => setShowAllTeamMembers((current) => !current)}
                  >
                    {showAllTeamMembers
                      ? 'Show Less'
                      : (calendarConfig.teamViewAllLabel ?? `View All (${hiddenTeamMemberCount})`)}
                  </button>
                ) : null}
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function EmployeeLeaveBalanceBreakdownPage({ displayName, mockAppState, setView }) {
  const dashboardData = injectDisplayName(employeeDashboardData, displayName)
  const leaveState = mockAppState.employee?.leave ?? { viewConfig: {} }
  const balanceConfig = leaveState.viewConfig?.leaveBalanceBreakdown ?? {}

  const sidebarIcon = (kind) => {
    if (kind === 'dashboard') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.7" /><path d="M10 10 13.4 6.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><circle cx="10" cy="10" r="1.2" fill="currentColor" /></svg>
    if (kind === 'apply') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="3.8" width="12" height="12.4" rx="2.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 7v6M7 10h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'requests') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 5.2h9.6M5.2 10h9.6M5.2 14.8h5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="4.2" cy="5.2" r=".9" fill="currentColor" /><circle cx="4.2" cy="10" r=".9" fill="currentColor" /><circle cx="4.2" cy="14.8" r=".9" fill="currentColor" /></svg>
    if (kind === 'calendar') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3.6" y="4.8" width="12.8" height="11.6" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 3.7v2.4M13.5 3.7v2.4M3.8 8h12.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    if (kind === 'balance') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.2 4.8h7.9a1 1 0 0 1 1 1v9.4l-2.5-1.5-2.1 1.5-2.1-1.5-2.2 1.5V5.8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    if (kind === 'timesheet') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 6.8v3.6l2.3 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    if (kind === 'help') return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.4 14.6v-4.2a4.6 4.6 0 1 1 9.2 0v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="3.8" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /><rect x="13.6" y="10.7" width="2.6" height="4" rx="1.1" stroke="currentColor" strokeWidth="1.5" /></svg>
    return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.6" /><path d="M10 13v-.1M8.3 7.8a2 2 0 1 1 3.2 1.6c-.8.6-1.3 1.1-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  }

  const navIconByLabel = {
    'Leave Dashboard': 'dashboard',
    'Apply Leave': 'apply',
    'My Leave Requests': 'requests',
    'Leave Calendar': 'calendar',
    'Leave Balance': 'balance',
    'Leave Policies': 'policy',
    Timesheet: 'timesheet',
    'Help Desk': 'help',
    FAQ: 'faq',
  }

  const cardToneClass = (tone) => tone ?? 'blue'

  return (
    <div className="employee-page leave-dashboard-page">
      <div className="employee-shell leave-dashboard-shell">
        <aside className="leave-dashboard-sidebar">
          <div className="leave-dashboard-brand">
            <div className="leave-dashboard-brand-mark">H</div>
            <strong>HRMS</strong>
          </div>

          <div className="leave-dashboard-sidebar-group">
            <span>{dashboardData.sidebarTitle ?? 'Leave Management'}</span>
            {(dashboardData.sections ?? []).map(({ label, view, badge, active }) => (
              <button
                type="button"
                key={label}
                className={`leave-dashboard-sidebar-link ${(view === 'employee-leave-balance' || active) ? 'active' : ''}`}
                onClick={() => setView(view)}
              >
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
                {badge ? <em>{badge}</em> : null}
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.policyTitle ?? 'Team Policy'}</span>
            {(dashboardData.policyLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>

          <div className="leave-dashboard-sidebar-group muted">
            <span>{dashboardData.supportTitle ?? 'Support'}</span>
            {(dashboardData.supportLinks ?? []).map(({ label, view }) => (
              <button type="button" key={label} className="leave-dashboard-sidebar-link" onClick={() => setView(view)}>
                <i>{sidebarIcon(navIconByLabel[label])}</i>
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        </aside>

        <main className="employee-main leave-dashboard-main leave-balance-main">
          <header className="leave-dashboard-topbar leave-balance-topbar">
            <div>
              <h1>{balanceConfig.title ?? 'Leave Balance Breakdown'}</h1>
              <p>{balanceConfig.subtitle ?? 'Track leave balances and usage'}</p>
            </div>
            <div className="leave-dashboard-topbar-actions">
              <button type="button" className="leave-dashboard-switcher" onClick={() => setView('employee-leave-dashboard')}>{balanceConfig.portalLabel ?? 'Employee Portal'}</button>
              <button type="button" className="leave-dashboard-alert" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-dashboard-profile">
                <span>{(displayName.trim().charAt(0) || 'S').toUpperCase()}</span>
                <strong>{displayName}</strong>
                <small>{balanceConfig.profileRole ?? 'Product Designer'}</small>
              </button>
            </div>
          </header>

          <section className="leave-balance-page">
            <div className="leave-balance-summary-grid">
              {(balanceConfig.summaryCards ?? []).map((card) => (
                <article key={card.label} className={`leave-balance-metric-card ${cardToneClass(card.tone)}`}>
                  <span className="leave-balance-metric-icon">{card.icon}</span>
                  <div>
                    <small>{card.label}</small>
                    <strong>{card.value}</strong>
                  </div>
                </article>
              ))}
            </div>

            <div className="leave-balance-policy-note">
              <span>i</span>
              <p>{balanceConfig.policyNote ?? 'Policy note'}</p>
            </div>

            <article className="leave-balance-table-card">
              <div className="leave-balance-table-head">
                <div>
                  <strong>{balanceConfig.tableTitle ?? 'Leave Balance Details'}</strong>
                  <p>{balanceConfig.tableSubtitle ?? 'Breakdown by leave category'}</p>
                </div>
                <div className="leave-balance-table-actions">
                  <button type="button" className="leave-balance-action-btn green">{balanceConfig.exportLabel ?? 'Export Table'}</button>
                  <button type="button" className="leave-balance-action-btn orange">{balanceConfig.historyLabel ?? 'Accrual History'}</button>
                </div>
              </div>

              <div className="leave-balance-table-grid">
                {(balanceConfig.columns ?? []).map((label) => (
                  <div key={label} className="leave-balance-table-header">{label}</div>
                ))}
                {(balanceConfig.rows ?? []).map((row) => (
                  <Fragment key={row.leaveType}>
                    <div className="leave-balance-table-cell leave-balance-type-cell">
                      <span className={`leave-balance-type-icon ${cardToneClass(row.tone)}`}></span>
                      <strong>{row.leaveType}</strong>
                    </div>
                    <div className="leave-balance-table-cell">{row.entitled}</div>
                    <div className="leave-balance-table-cell">{row.accrued}</div>
                    <div className="leave-balance-table-cell">{row.used}</div>
                    <div className="leave-balance-table-cell">{row.pending}</div>
                    <div className="leave-balance-table-cell emphasis">{row.remaining}</div>
                    <div className="leave-balance-table-cell muted">{row.carryForward}</div>
                  </Fragment>
                ))}
                <div className="leave-balance-table-cell total-label">{balanceConfig.totalRowLabel ?? 'Total Summary'}</div>
                <div className="leave-balance-table-cell total-cell">{balanceConfig.totalRow?.entitled ?? '--'}</div>
                <div className="leave-balance-table-cell total-cell">{balanceConfig.totalRow?.accrued ?? '--'}</div>
                <div className="leave-balance-table-cell total-cell">{balanceConfig.totalRow?.used ?? '--'}</div>
                <div className="leave-balance-table-cell total-cell">{balanceConfig.totalRow?.pending ?? '--'}</div>
                <div className="leave-balance-table-cell total-cell highlight">{balanceConfig.totalRow?.remaining ?? '--'}</div>
                <div className="leave-balance-table-cell total-cell">{balanceConfig.totalRow?.carryForward ?? '--'}</div>
              </div>
            </article>

            <article className="leave-balance-notes-card">
              <strong>{balanceConfig.notesTitle ?? 'Important Notes & Guidelines'}</strong>
              <div className="leave-balance-notes-grid">
                {(balanceConfig.notes ?? []).map((note, index) => (
                  <p key={index}>{note}</p>
                ))}
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeLeaveApprovalsSharedPage() {
  const leaveState = mockAppState.employee?.leave ?? { leaveBalance: [], leaveRequests: [] }
  const requests = leaveState.leaveRequests ?? []
  const managerRequests = [
    {
      id: 101,
      employee: 'Sarah Johnson',
      role: 'UI/UX Designer',
      avatar: 'SJ',
      avatarClass: 'avatar-sarah',
      type: 'CL',
      leaveType: 'Casual Leave (CL)',
      fromDate: 'May 15, 2024',
      toDate: 'May 16, 2024',
      range: 'May 15-16',
      days: 2,
      reason: 'Family function',
      status: 'Pending',
      availableBalance: '8 / 12 Days',
      history: [
        ['Apr 10-11', 'Casual Leave (CL) â€¢ Approved'],
        ['Feb 5', 'Sick Leave (SL) â€¢ Approved'],
        ['Jan 12', 'Comp-Off (CO) â€¢ Approved'],
      ],
    },
    {
      id: 102,
      employee: 'Michael Brown',
      role: 'Frontend Developer',
      avatar: 'MB',
      avatarClass: 'avatar-michael',
      type: 'AL',
      leaveType: 'Annual Leave (AL)',
      fromDate: 'May 20, 2024',
      toDate: 'May 22, 2024',
      range: 'May 20-22',
      days: 3,
      reason: 'Fever and cold',
      status: 'Pending',
      availableBalance: '10 / 15 Days',
      history: [
        ['Mar 18', 'Sick Leave (SL) â€¢ Approved'],
        ['Feb 22-23', 'Annual Leave (AL) â€¢ Approved'],
      ],
    },
    {
      id: 103,
      employee: 'Emily Davis',
      role: 'Product Manager',
      avatar: 'ED',
      avatarClass: 'avatar-emily',
      type: 'SL',
      leaveType: 'Sick Leave (SL)',
      fromDate: 'May 27, 2024',
      toDate: 'May 29, 2024',
      range: 'May 27-29',
      days: 3,
      reason: 'Personal work',
      status: 'Pending',
      availableBalance: '6 / 12 Days',
      history: [
        ['Apr 2', 'Work From Home â€¢ Approved'],
        ['Jan 8', 'Sick Leave (SL) â€¢ Approved'],
      ],
    },
    ...requests.map((request, index) => ({
      id: request.id ?? 200 + index,
      employee: ['Alex Carter', 'Priya Shah', 'Rahul Mehta'][index % 3],
      role: ['UI Designer', 'HR Executive', 'QA Engineer'][index % 3],
      avatar: ['AC', 'PS', 'RM'][index % 3],
      avatarClass: ['avatar-sarah', 'avatar-michael', 'avatar-emily'][index % 3],
      type:
        request.type === 'Casual Leave'
          ? 'CL'
          : request.type === 'Sick Leave'
            ? 'SL'
            : request.type === 'Earned Leave'
              ? 'EL'
              : 'PL',
      leaveType: request.type,
      fromDate: request.fromDate,
      toDate: request.toDate,
      range: `${request.fromDate} - ${request.toDate}`,
      days: request.days,
      reason: request.reason,
      status: request.status,
      availableBalance: `${leaveState.leaveBalance.find((item) => item.leaveType === request.type)?.balance ?? 0} / ${leaveState.leaveBalance.find((item) => item.leaveType === request.type)?.total ?? 0} Days`,
      history: [['Last request', `${request.type} â€¢ ${request.status}`]],
    })),
  ]

  const [activeTab, setActiveTab] = l.useState('Pending')
  const [selectedRequestId, setSelectedRequestId] = l.useState(
    managerRequests.find((item) => item.status === 'Pending')?.id ?? managerRequests[0]?.id ?? null,
  )

  const filteredRequests = managerRequests.filter((item) =>
    activeTab === 'Pending' ? item.status === 'Pending' : item.status === activeTab,
  )
  const selectedRequest = filteredRequests.length
    ? (
        managerRequests.find((item) => item.id === selectedRequestId && filteredRequests.some((request) => request.id === item.id)) ??
        filteredRequests[0]
      )
    : null

  const pendingCount = managerRequests.filter((item) => item.status === 'Pending').length
  const approvedCount = managerRequests.filter((item) => item.status === 'Approved').length
  const rejectedCount = managerRequests.filter((item) => item.status === 'Rejected').length

  return (
    <div className="employee-page assets-page leave-figma-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-leave" setView={_setView} />
        <main className="employee-main assets-main leave-figma-main">
          <header className="manager-view-topbar">
            <div>
              <h1>Leave Approvals</h1>
              <p>Review and approve leave requests from your team</p>
            </div>
            <div className="manager-view-topbar-actions">
              <button
                type="button"
                className="manager-view-logo-toggle"
                aria-label="Open employee leave view"
                title="Employee View"
                onClick={() => t('employee-leave')}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="9" cy="8" r="2.75" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M4.5 17.25c.42-2.62 2.3-4.25 4.5-4.25 2.2 0 4.08 1.63 4.5 4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M16.25 7.25h3.25M17.9 5.6v3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
              <button type="button" className="leave-figma-bell-btn" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-figma-user-chip" aria-label="Profile">
                <span>{userInitial}</span>
              </button>
            </div>
          </header>

          <section className="manager-approvals-overview">
            {[
              ['Pending Requests', String(pendingCount), 'Requests waiting for approval', 'pending', 'â—”'],
              ['Approved (This Week)', String(approvedCount || 12), 'Requests approved this week', 'approved', 'âœ“'],
              ['Rejected (This Week)', String(rejectedCount || 3), 'Requests rejected this week', 'rejected', 'Ã—'],
            ].map(([label, value, note, tone, icon]) => (
              <article className={`manager-metric-card ${tone}`} key={label}>
                <div className="manager-metric-icon">{icon}</div>
                <div>
                  <strong>{value}</strong>
                  <span>{label}</span>
                  <small>{note}</small>
                </div>
              </article>
            ))}
          </section>

          <section className="manager-approvals-layout">
            <article className="leave-figma-board-card manager-request-board">
              <div className="manager-request-head">
                <div className="manager-request-head-copy">
                  <strong>{activeTab} Requests</strong>
                  <span>{filteredRequests.length} request{filteredRequests.length === 1 ? '' : 's'} in this view</span>
                </div>
                <div className="manager-status-tabs">
                  {['Pending', 'Approved', 'Rejected'].map((tab) => (
                    <button
                      type="button"
                      key={tab}
                      className={`manager-status-tab ${activeTab === tab ? 'active' : ''}`}
                      onClick={() => {
                        setActiveTab(tab)
                        const nextSelection = managerRequests.find((item) => item.status === tab)
                        if (nextSelection) setSelectedRequestId(nextSelection.id)
                      }}
                    >
                      {tab}
                      <span className="manager-status-tab-count">
                        {managerRequests.filter((item) => item.status === tab).length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="manager-filter-row">
                <label className="manager-search-field">
                  <span>âŒ•</span>
                  <input type="text" placeholder="Search by employee name..." />
                </label>
                <button type="button" className="manager-filter-btn">Leave Type</button>
                <button type="button" className="manager-filter-btn">Date Range</button>
                <button type="button" className="manager-filter-btn">Department</button>
                <button type="button" className="manager-filter-btn">Filters</button>
              </div>

              <div className="manager-request-table">
                {['Employee', 'Leave Type', 'Date Range', 'Days', 'Reason', 'Status', 'Actions'].map((label) => (
                  <div className="manager-request-header" key={label}>{label}</div>
                ))}
                {filteredRequests.map((item) => (
                  <Fragment key={item.id}>
                    <div
                      className={`manager-request-row ${selectedRequest?.id === item.id ? 'active' : ''}`}
                      onClick={() => setSelectedRequestId(item.id)}
                    >
                      <div className="manager-person-cell">
                        <div className={`manager-avatar ${item.avatarClass}`}>{item.avatar}</div>
                        <div>
                          <strong>{item.employee}</strong>
                          <span>{item.role}</span>
                        </div>
                      </div>
                      <div className="manager-request-cell">{item.type}</div>
                      <div className="manager-request-cell">{item.range}</div>
                      <div className="manager-request-cell">{item.days} days</div>
                      <div className="manager-request-cell">{item.reason}</div>
                      <div className="manager-request-cell">
                        <span className={`manager-table-status ${item.status.toLowerCase()}`}>{item.status}</span>
                      </div>
                      <div className="manager-request-actions">
                        <button type="button" className="request-action approve">âœ“</button>
                        <button type="button" className="request-action reject">Ã—</button>
                        <button type="button" className="request-action more">â—‰</button>
                      </div>
                    </div>
                  </Fragment>
                ))}
                {!filteredRequests.length ? (
                  <div className="manager-request-empty">No leave requests match the selected filters.</div>
                ) : null}
              </div>
            </article>

            <aside className="leave-figma-side-card manager-detail-panel">
              <div className="manager-detail-head">
                <strong>Leave Request Details</strong>
                <button type="button" className="manager-detail-close">Ã—</button>
              </div>

              {selectedRequest ? (
                <>
                  <div className="manager-detail-profile">
                    <div className={`manager-avatar large ${selectedRequest.avatarClass}`}>{selectedRequest.avatar}</div>
                    <div className="manager-detail-profile-copy">
                      <strong>{selectedRequest.employee}</strong>
                      <span>{selectedRequest.role}</span>
                      <div className="manager-detail-badges">
                        <span className="manager-detail-type">{selectedRequest.leaveType}</span>
                        <span className={`manager-table-status ${selectedRequest.status.toLowerCase()}`}>{selectedRequest.status}</span>
                      </div>
                    </div>
                  </div>

                  <div className="manager-detail-card">
                    <div className="manager-detail-row">
                      <span>Leave Type</span>
                      <strong>{selectedRequest.leaveType}</strong>
                    </div>
                    <div className="manager-detail-row">
                      <span>Duration</span>
                      <strong>{selectedRequest.fromDate} - {selectedRequest.toDate}</strong>
                    </div>
                    <div className="manager-detail-row">
                      <span>Total Days</span>
                      <strong>{selectedRequest.days} Days</strong>
                    </div>
                    <div className="manager-detail-row">
                      <span>Available Balance</span>
                      <strong className="manager-detail-link">{selectedRequest.availableBalance}</strong>
                    </div>
                  </div>

                  <div className="manager-detail-section">
                    <label>Reason</label>
                    <div className="manager-note-box">{selectedRequest.reason}</div>
                  </div>

                  <div className="manager-detail-section">
                    <label>Previous History</label>
                    <div className="manager-history-list">
                      {selectedRequest.history.map(([date, note]) => (
                        <div key={`${date}-${note}`}>
                          <strong>{date}</strong>
                          <span>{note}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="manager-detail-section">
                    <textarea rows="4" placeholder="Add Comment (Optional)" />
                  </div>

                  <div className="manager-detail-actions">
                    <button type="button" className="secondary-btn compact-btn manager-reject-btn">Reject</button>
                    <button type="button" className="primary-btn compact-primary manager-approve-btn">Approve</button>
                  </div>
                </>
              ) : null}
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeLeaveApprovalsDynamicPage() {
  const leaveState = mockAppState.employee?.leave ?? { leaveBalance: [], leaveRequests: [] }
  const requests = leaveState.leaveRequests ?? []
  const approvalsConfig = leaveApprovalsData
  const parseMonthValue = (value) => {
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? null : new Date(parsed)
  }
  const managerRequests = [
    ...approvalsConfig.seedRequests,
    ...requests.map((request, index) => {
      const template = approvalsConfig.requestTemplatePool[index % approvalsConfig.requestTemplatePool.length]
      const leaveBalanceItem = leaveState.leaveBalance.find((item) => item.leaveType === request.type)

      return {
        id: request.id ?? 200 + index,
        employee: template.employee,
        role: template.role,
        department:
          template.role === 'UI Designer'
            ? 'Design'
            : template.role === 'HR Executive'
              ? 'HR'
              : 'Engineering',
        avatar: template.avatar,
        avatarClass: template.avatarClass,
        type:
          request.type === 'Casual Leave'
            ? 'CL'
            : request.type === 'Sick Leave'
              ? 'SL'
              : request.type === 'Earned Leave'
                ? 'EL'
                : 'PL',
        leaveType: request.type,
        fromDate: request.fromDate,
        toDate: request.toDate,
        range: `${request.fromDate} - ${request.toDate}`,
        days: request.days,
        reason: request.reason,
        status: request.status,
        availableBalance: `${leaveBalanceItem?.balance ?? 0} / ${leaveBalanceItem?.total ?? 0} Days`,
        history: [['Last request', `${request.type} - ${request.status}`]],
      }
    }),
  ]

  const [activeTab, setActiveTab] = l.useState(approvalsConfig.tabs[0] ?? 'Pending')
  const [selectedRequestId, setSelectedRequestId] = l.useState(
    managerRequests.find((item) => item.status === (approvalsConfig.tabs[0] ?? 'Pending'))?.id ?? managerRequests[0]?.id ?? null,
  )
  const [filterState, setFilterState] = l.useState(() =>
    approvalsConfig.filters.reduce((accumulator, filter) => {
      accumulator[filter.key] = ''
      return accumulator
    }, {}),
  )

  const filteredRequests = managerRequests.filter((item) => {
    if (item.status !== activeTab) return false

    const searchValue = filterState.search?.trim().toLowerCase()
    if (searchValue) {
      const searchTarget = `${item.employee} ${item.role} ${item.reason} ${item.leaveType}`.toLowerCase()
      if (!searchTarget.includes(searchValue)) return false
    }

    if (filterState.leaveType && item.leaveType !== filterState.leaveType) return false
    if (filterState.department && item.department !== filterState.department) return false

    if (filterState.dateRange === 'May 2024') {
      const fromDate = parseMonthValue(item.fromDate)
      if (!fromDate || fromDate.getMonth() !== 4 || fromDate.getFullYear() !== 2024) return false
    }

    if (filterState.dateRange === 'Second Half of May') {
      const fromDate = parseMonthValue(item.fromDate)
      if (!fromDate || fromDate.getMonth() !== 4 || fromDate.getDate() < 16) return false
    }

    if (filterState.dateRange === '3 Days or More' && item.days < 3) return false

    if (filterState.quickFilter === 'Pending Only' && item.status !== 'Pending') return false
    if (filterState.quickFilter === 'Multi-day Leave' && item.days < 2) return false
    if (filterState.quickFilter === 'Low Balance') {
      const remainingBalance = Number.parseInt(item.availableBalance, 10)
      if (Number.isNaN(remainingBalance) || remainingBalance > 8) return false
    }

    return true
  })
  const selectedRequest = filteredRequests.length
    ? (
        managerRequests.find(
          (item) => item.id === selectedRequestId && filteredRequests.some((request) => request.id === item.id),
        ) ?? filteredRequests[0]
      )
    : null

  const metricValueByStatus = {
    Pending: managerRequests.filter((item) => item.status === 'Pending').length,
    Approved: managerRequests.filter((item) => item.status === 'Approved').length,
    Rejected: managerRequests.filter((item) => item.status === 'Rejected').length,
  }

  const detailFieldValues = selectedRequest
    ? {
        leaveType: selectedRequest.leaveType,
        duration: `${selectedRequest.fromDate} - ${selectedRequest.toDate}`,
        totalDays: `${selectedRequest.days} Days`,
        availableBalance: selectedRequest.availableBalance,
      }
    : {}

  l.useEffect(() => {
    if (!filteredRequests.length) {
      if (selectedRequestId !== null) setSelectedRequestId(null)
      return
    }

    if (!filteredRequests.some((item) => item.id === selectedRequestId)) {
      setSelectedRequestId(filteredRequests[0].id)
    }
  }, [filteredRequests, selectedRequestId])

  return (
    <div className="employee-page assets-page leave-figma-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-leave" setView={_setView} />
        <main className="employee-main assets-main leave-figma-main">
          <header className="manager-view-topbar">
            <div>
              <h1>{approvalsConfig.header.title}</h1>
              <p>{approvalsConfig.header.subtitle}</p>
            </div>
            <div className="manager-view-topbar-actions">
              <button
                type="button"
                className="manager-view-logo-toggle"
                aria-label="Open employee leave view"
                title="Employee View"
                onClick={() => t('employee-leave')}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="9" cy="8" r="2.75" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M4.5 17.25c.42-2.62 2.3-4.25 4.5-4.25 2.2 0 4.08 1.63 4.5 4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M16.25 7.25h3.25M17.9 5.6v3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
              <button type="button" className="leave-figma-bell-btn" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-figma-user-chip" aria-label="Profile">
                <span>{userInitial}</span>
              </button>
            </div>
          </header>

          <section className="manager-approvals-overview">
            {approvalsConfig.metrics.map(({ label, note, tone, icon, status, fallbackValue }) => (
              <article className={`manager-metric-card ${tone}`} key={label}>
                <div className="manager-metric-icon">{icon}</div>
                <div>
                  <strong>{String(metricValueByStatus[status] || fallbackValue || 0)}</strong>
                  <span>{label}</span>
                  <small>{note}</small>
                </div>
              </article>
            ))}
          </section>

          <section className="manager-approvals-layout">
            <article className="leave-figma-board-card manager-request-board">
              <div className="manager-request-head">
                <div className="manager-request-head-copy">
                  <strong>{activeTab} Requests</strong>
                  <span>{filteredRequests.length} request{filteredRequests.length === 1 ? '' : 's'} in this view</span>
                </div>
                <div className="manager-status-tabs">
                  {approvalsConfig.tabs.map((tab) => (
                    <button
                      type="button"
                      key={tab}
                      className={`manager-status-tab ${activeTab === tab ? 'active' : ''}`}
                      onClick={() => {
                        setActiveTab(tab)
                        const nextSelection = managerRequests.find((item) => item.status === tab)
                        if (nextSelection) setSelectedRequestId(nextSelection.id)
                      }}
                    >
                      {tab}
                      <span className="manager-status-tab-count">
                        {managerRequests.filter((item) => item.status === tab).length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="manager-filter-row">
                {approvalsConfig.filters.map((filter) =>
                  filter.type === 'search' ? (
                    <label className="manager-search-field" key={filter.key}>
                      <span>âŒ•</span>
                      <input
                        type="text"
                        placeholder={filter.placeholder}
                        value={filterState[filter.key] ?? ''}
                        onChange={(event) =>
                          setFilterState((current) => ({ ...current, [filter.key]: event.target.value }))
                        }
                      />
                    </label>
                  ) : filter.type === 'select' ? (
                    <label className="manager-filter-control" key={filter.key}>
                      <select
                        className="manager-filter-btn"
                        value={filterState[filter.key] ?? ''}
                        onChange={(event) =>
                          setFilterState((current) => ({ ...current, [filter.key]: event.target.value }))
                        }
                      >
                        <option value="">{filter.allLabel ?? filter.label}</option>
                        {(filter.options ?? []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <button type="button" className="manager-filter-btn" key={filter.label}>
                      {filter.label}
                    </button>
                  ),
                )}
              </div>

              <div className="manager-request-table">
                {approvalsConfig.tableColumns.map((label) => (
                  <div className="manager-request-header" key={label}>{label}</div>
                ))}
                {filteredRequests.map((item) => (
                  <Fragment key={item.id}>
                    <div
                      className={`manager-request-row ${selectedRequest?.id === item.id ? 'active' : ''}`}
                      onClick={() => setSelectedRequestId(item.id)}
                    >
                      <div className="manager-person-cell">
                        <div className={`manager-avatar ${item.avatarClass}`}>{item.avatar}</div>
                        <div>
                          <strong>{item.employee}</strong>
                          <span>{item.role}</span>
                        </div>
                      </div>
                      <div className="manager-request-cell">{item.type}</div>
                      <div className="manager-request-cell">{item.range}</div>
                      <div className="manager-request-cell">{item.days} days</div>
                      <div className="manager-request-cell">{item.reason}</div>
                      <div className="manager-request-cell">
                        <span className={`manager-table-status ${item.status.toLowerCase()}`}>{item.status}</span>
                      </div>
                      <div className="manager-request-actions">
                        <button type="button" className="request-action approve">âœ“</button>
                        <button type="button" className="request-action reject">Ã—</button>
                        <button type="button" className="request-action more">â—Ž</button>
                      </div>
                    </div>
                  </Fragment>
                ))}
              </div>
            </article>

            <aside className="leave-figma-side-card manager-detail-panel">
              <div className="manager-detail-head">
                <strong>{approvalsConfig.detailPanel.title}</strong>
                <button type="button" className="manager-detail-close">Ã—</button>
              </div>

              {selectedRequest ? (
                <>
                  <div className="manager-detail-profile">
                    <div className={`manager-avatar large ${selectedRequest.avatarClass}`}>{selectedRequest.avatar}</div>
                    <div className="manager-detail-profile-copy">
                      <strong>{selectedRequest.employee}</strong>
                      <span>{selectedRequest.role}</span>
                      <div className="manager-detail-badges">
                        <span className="manager-detail-type">{selectedRequest.leaveType}</span>
                        <span className={`manager-table-status ${selectedRequest.status.toLowerCase()}`}>{selectedRequest.status}</span>
                      </div>
                    </div>
                  </div>

                  <div className="manager-detail-card">
                    {approvalsConfig.detailPanel.fields.map(({ label, key, className }) => (
                      <div className="manager-detail-row" key={key}>
                        <span>{label}</span>
                        <strong className={className || ''}>{detailFieldValues[key]}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="manager-detail-section">
                    <label>{approvalsConfig.detailPanel.reasonLabel}</label>
                    <div className="manager-note-box">{selectedRequest.reason}</div>
                  </div>

                  <div className="manager-detail-section">
                    <label>{approvalsConfig.detailPanel.historyLabel}</label>
                    <div className="manager-history-list">
                      {selectedRequest.history.map(([date, note]) => (
                        <div key={`${date}-${note}`}>
                          <strong>{date}</strong>
                          <span>{note}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="manager-detail-section">
                    <textarea rows="4" placeholder={approvalsConfig.detailPanel.commentPlaceholder} />
                  </div>

                  <div className="manager-detail-actions">
                    <button type="button" className="secondary-btn compact-btn manager-reject-btn">{approvalsConfig.detailPanel.actions.reject}</button>
                    <button type="button" className="primary-btn compact-primary manager-approve-btn">{approvalsConfig.detailPanel.actions.approve}</button>
                  </div>
                </>
              ) : null}
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeTimeSheetDynamicPage() {
  const config = mockAppState.employee?.timeSheet ?? timeSheetData ?? {}
  const header = config.header ?? {}
  const entryCard = config.entryCard ?? {}
  const history = config.history ?? {}
  const activityCard = config.activityCard ?? {}
  const submissionSchedule = config.submissionSchedule ?? {}
  const upcomingLeaves = config.upcomingLeaves ?? {}
  const statCards = Array.isArray(config.stats) ? config.stats : []
  const entryFields = Array.isArray(entryCard.fields) ? entryCard.fields : []
  const historyRows = Array.isArray(history.rows) ? history.rows : []
  const historyColumns = Array.isArray(history.columns) ? history.columns : []
  const tabItems = Array.isArray(header.tabs) ? header.tabs : []
  const defaultEntryForm = l.useMemo(
    () =>
      entryFields.reduce((accumulator, field) => {
        accumulator[field.name] = field.value ?? ''
        return accumulator
      }, { description: '' }),
    [entryFields],
  )
  const [entryForm, setEntryForm] = l.useState(() =>
    defaultEntryForm,
  )
  l.useEffect(() => {
    setEntryForm((current) => ({
      ...defaultEntryForm,
      description: current.description ?? '',
    }))
  }, [defaultEntryForm])
  const description = entryForm.description ?? ''
  const handleEntryFieldChange = (name, value) => {
    setEntryForm((current) => ({
      ...current,
      [name]: value,
    }))
  }
  const handleAddEntry = () => {
    setEntryForm({
      ...defaultEntryForm,
      task: 'Select Task',
      hours: '0h 00m',
      description: '',
    })
  }
  const handleSaveEntry = () => {
    const nextEntry = {
      date: String(entryForm.date ?? ''),
      task: String(entryForm.task ?? ''),
      hours: String(entryForm.hours ?? ''),
      type: String(entryForm.type ?? ''),
      description: description.trim(),
    }
    if (!nextEntry.date || !nextEntry.description || !nextEntry.hours || !nextEntry.type || !nextEntry.task || nextEntry.task === 'Select Task' || nextEntry.hours === '0h 00m') {
      return
    }
    setMockAppState((state) => addTimeSheetEntry(state, nextEntry))
    setShowSavePopup(true)
    setEntryForm({
      ...defaultEntryForm,
      task: 'Select Task',
      hours: '0h 00m',
      description: '',
    })
  }
  const getStatIcon = (tone) => {
    if (tone === 'amber') return 'OT'
    if (tone === 'green') return 'WD'
    if (tone === 'violet') return 'LD'
    return 'TH'
  }

  return (
    <div className="employee-page assets-page leave-figma-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-time-sheet" setView={_setView} />
        <main className="employee-main assets-main leave-figma-main timesheet-figma-main">
          <header className="leave-figma-topbar timesheet-figma-topbar">
            <div className="leave-figma-head timesheet-figma-head">
              <div>
                <h1>{header.title ?? 'Leave Management'}</h1>
                <p>{header.subtitle ?? 'Manage your leaves, tasks and overtime for the week'}</p>
              </div>
              <div className="timesheet-tab-strip" aria-label="Time sheet sections">
                {tabItems.map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    className={tab.active ? 'active' : ''}
                    onClick={() => _setView(tab.view)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="leave-figma-actions">
              <button type="button" className="leave-figma-range-btn">{header.rangeLabel ?? 'May 12 - May 18, 2024'}</button>
              <button type="button" className="leave-figma-today-btn">Today</button>
              <button type="button" className="leave-figma-bell-btn" aria-label="Notifications"><span></span></button>
              <button type="button" className="leave-figma-user-chip" aria-label="Profile">
                <span>{userInitial}</span>
              </button>
            </div>
          </header>

          <section className="timesheet-figma-layout">
            <div className="timesheet-figma-main-column">
              <article className="timesheet-card">
                <div className="timesheet-card-head">
                  <div>
                    <strong>{entryCard.title ?? 'Add Time Sheet Entry'}</strong>
                    <p>{entryCard.subtitle ?? 'Log your work hours for the selected period'}</p>
                  </div>
                  <button type="button" className="timesheet-primary-inline-btn" onClick={handleAddEntry}>
                    {entryCard.buttonLabel ?? '+ Add Entry'}
                  </button>
                </div>

                <div className="timesheet-form-grid">
                  {entryFields.map((field) => (
                    <label key={field.name} className="timesheet-field">
                      <span>{field.label}</span>
                      {field.type === 'select' ? (
                        <select value={entryForm[field.name] ?? field.value ?? ''} onChange={(event) => handleEntryFieldChange(field.name, event.target.value)}>
                          {(field.options ?? []).map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      ) : (
                        <input type={field.type ?? 'text'} value={entryForm[field.name] ?? field.value ?? ''} onChange={(event) => handleEntryFieldChange(field.name, event.target.value)} />
                      )}
                    </label>
                  ))}
                </div>

                <label className="timesheet-field timesheet-field-full">
                  <span>{entryCard.description?.label ?? 'Description'}</span>
                  <textarea
                    rows="4"
                    maxLength={entryCard.description?.maxLength ?? 200}
                    placeholder={entryCard.description?.placeholder ?? 'What did you work on?'}
                    value={description}
                    onChange={(event) => handleEntryFieldChange('description', event.target.value)}
                  ></textarea>
                  <small>{description.length}/{entryCard.description?.maxLength ?? 200}</small>
                </label>

                <div className="timesheet-entry-actions">
                  <button type="button" className="timesheet-submit-btn" onClick={handleSaveEntry}>
                    {entryCard.submitLabel ?? 'Save Entry'}
                  </button>
                </div>
              </article>

              <article className="timesheet-card">
                <div className="timesheet-card-head timesheet-history-head">
                  <div>
                    <strong>{history.title ?? 'Time Sheet History'}</strong>
                    <p>{history.subtitle ?? '(Last 3 Months Only)'}</p>
                  </div>
                  <button type="button" className="timesheet-link-btn">{history.actionLabel ?? 'Export'}</button>
                </div>

                <div className="timesheet-history-table">
                  <div className="timesheet-history-row timesheet-history-row-head">
                    {historyColumns.map((column) => (
                      <span key={column}>{column}</span>
                    ))}
                  </div>

                  {historyRows.map((row) => (
                    <div className="timesheet-history-row" key={`${row.period}-${row.submittedOn}`}>
                      <div className="timesheet-history-period">
                        <strong>{row.period}</strong>
                        <small>{row.days}</small>
                      </div>
                      <span>{row.submittedOn}</span>
                      <strong>{row.hours}</strong>
                      <span><em className="timesheet-status-chip success">{row.status}</em></span>
                      <button type="button" className="timesheet-inline-link">{row.action}</button>
                    </div>
                  ))}
                </div>

                <div className="timesheet-footnote">{history.footerNote ?? 'Only the last 3 months of time sheets are stored.'}</div>
              </article>

              <section className="timesheet-stat-grid">
                {statCards.map((card) => (
                  <article className="timesheet-stat-card" key={card.label}>
                    <div className="timesheet-stat-top">
                      <span className="timesheet-stat-label">{card.label}</span>
                      <span className={`timesheet-stat-icon ${card.tone ?? 'blue'}`} aria-hidden="true">
                        {getStatIcon(card.tone)}
                      </span>
                    </div>
                    <strong>{card.value}</strong>
                    <small>{card.note}</small>
                  </article>
                ))}
              </section>
            </div>

            <aside className="timesheet-figma-side">
              <article className="timesheet-card timesheet-side-card">
                <div className="timesheet-side-head">
                  <strong>{activityCard.title ?? 'Recent Activity'}</strong>
                </div>
                <div className="timesheet-side-list">
                  {(activityCard.items ?? []).map((item) => (
                    <div className="timesheet-meta-row" key={item.label}>
                      <span>{item.label}</span>
                      <strong className={item.tone === 'success' ? 'success' : ''}>{item.value}</strong>
                    </div>
                  ))}
                </div>
                <button type="button" className="timesheet-link-btn side-link">{activityCard.linkLabel ?? 'View Details'}</button>
              </article>

              <article className="timesheet-card timesheet-side-card timesheet-schedule-card">
                <div className="timesheet-side-head">
                  <strong>{submissionSchedule.title ?? 'Submission Schedule'}</strong>
                </div>
                <p className="timesheet-side-copy">
                  {submissionSchedule.description ?? 'Time sheets are submitted twice monthly. Please adhere to the schedule below:'}
                </p>
                <div className="timesheet-schedule-list">
                  {(submissionSchedule.items ?? []).map((item) => (
                    <div className="timesheet-schedule-item" key={item.step}>
                      <span>{item.step}</span>
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.note}</small>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="timesheet-warning-note">{submissionSchedule.footnote ?? 'Late submissions may require manager approval.'}</div>
              </article>

              <article className="timesheet-card timesheet-side-card">
                <div className="timesheet-side-head">
                  <strong>{upcomingLeaves.title ?? 'Upcoming Leaves'}</strong>
                  <button type="button" className="timesheet-link-btn">{upcomingLeaves.actionLabel ?? 'View All'}</button>
                </div>
                <div className="timesheet-upcoming-list">
                  {(upcomingLeaves.items ?? []).map((item) => (
                    <article className="timesheet-upcoming-item" key={`${item.title}-${item.dateRange}`}>
                      <div className="timesheet-upcoming-head">
                        <strong>{item.title}</strong>
                        <em className={`timesheet-status-chip ${item.statusTone === 'success' ? 'success' : ''}`}>{item.status}</em>
                      </div>
                      <div className="timesheet-upcoming-meta">
                        <span>{item.badge}</span>
                        <small>{item.dateRange}</small>
                      </div>
                      <div className="timesheet-upcoming-duration">{item.duration}</div>
                    </article>
                  ))}
                  {!(upcomingLeaves.items ?? []).length ? (
                    <div className="timesheet-empty-note">{upcomingLeaves.emptyLabel ?? 'No more upcoming leaves scheduled'}</div>
                  ) : (
                    <div className="timesheet-empty-note">{upcomingLeaves.emptyLabel ?? 'No more upcoming leaves scheduled'}</div>
                  )}
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}

function _employeeTimeSheetSharedPage() {
  return _employeeSharedLegacyPage('employee-time-sheet', Me())
}

function _employeePayrollSharedPage() {
  return _employeeSharedLegacyPage('employee-payroll', Ne())
}

function _employeeAllAssetsPage() {
  const assets = [
    ['MacBook Pro M2', 'Hardware - Laptop', 'AST-2024-001', 'C02XL0J7JG5J', 'Active', 'Jan 12, 2024', 'Laptop'],
    ['iPhone 14 Pro', 'Hardware - Mobile', 'AST-2024-045', 'F17DB9Q0P1', 'Active', 'Mar 05, 2024', 'Phone'],
    ['Sony WH-1000XM5', 'Accessories - Audio', 'AST-2024-112', 'SNY-8829104', 'Damaged', 'Mar 10, 2024', 'Audio'],
    ['Dell UltraSharp 27"', 'Hardware - Monitor', 'AST-2023-078', 'DL-U27-9902X', 'Active', 'Nov 20, 2023', 'Monitor'],
    ['Logitech MX Keys', 'Accessories - Keyboard', 'AST-2023-055', 'LGT-MXKY-4410', 'Returned', 'Sep 03, 2023', 'Keyboard'],
    ['Logitech MX Master 3', 'Accessories - Mouse', 'AST-2023-061', 'LGT-MXM3-7714', 'Active', 'Oct 14, 2023', 'Mouse'],
    ['Logitech Brio 4K', 'Accessories - Webcam', 'AST-2024-033', 'LGT-BR4K-5521', 'Returned', 'Feb 18, 2024', 'Webcam'],
    ['USB-C Dock Station', 'Accessories - Hub', 'AST-2024-089', 'ANKER-USB7-0032', 'Damaged', 'Apr 02, 2024', 'Dock'],
  ]

  return (
    <div className="employee-page assets-page assets-page-list">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-assets" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar">
            <h1>My Assets</h1>
            <div className="assets-page-list-tools">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <div className="assets-page-list-profile">
                <div>
                  <strong>{displayName}</strong>
                  <span>Product Designer</span>
                </div>
                <button type="button" className="assets-avatar" aria-label="Profile">{userInitial}</button>
              </div>
            </div>
          </header>

          <div className="assets-breadcrumb">My Assets &gt; <strong>All Assets</strong></div>

          <section className="assets-list-head">
            <div>
              <h2>All Assets</h2>
              <p>View all assets assigned to you</p>
            </div>
          </section>

            <section className="assets-table-card assets-all-table-card">
              <div className="assets-list-filters">
                <label className="assets-search-field">
                  <span className="assets-search-glyph" aria-hidden="true"></span>
                  <input type="text" placeholder="Search assets..." />
                </label>
              <select defaultValue="All Status">
                <option>All Status</option>
                <option>Active</option>
                <option>Damaged</option>
                <option>Returned</option>
              </select>
              <select defaultValue="Newest">
                <option>Newest</option>
                <option>Oldest</option>
              </select>
              <div className="assets-found-count">8 assets found</div>
            </div>

            <div className="assets-table-wrap">
              <table className="assets-table">
                <thead>
                  <tr>
                    <th>Asset Name</th>
                    <th>Asset ID</th>
                    <th>Serial Number</th>
                    <th>Status</th>
                    <th>Assigned Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map(([name, type, id, serial, status, assignedDate, icon]) => (
                    <tr key={id}>
                      <td>
                        <div className="assets-name-cell">
                          <span className="assets-device-icon small">{icon[0]}</span>
                          <div>
                            <strong>{name}</strong>
                            <small>{type}</small>
                          </div>
                        </div>
                      </td>
                      <td>{id}</td>
                      <td>{serial}</td>
                      <td><span className={`assets-status-pill status-${status.toLowerCase()}`}>{status}</span></td>
                      <td>{assignedDate}</td>
                      <td className="assets-actions-cell">
                        <div className="assets-table-actions">
                          <button type="button" className="assets-inline-link" onClick={() => _setView('employee-asset-details')}>View Details</button>
                          <button type="button" className="assets-inline-link issue-link">Raise Issue</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="assets-table-footer">
              <span>Showing 1-8 of 8 assets</span>
              <div className="assets-pagination">
                <button type="button">Previous</button>
                <button type="button" className="active">1</button>
                <button type="button">2</button>
                <button type="button">3</button>
                <button type="button">Next</button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetRequestsPage() {
  const requests = [
    ['#REQ-8821', 'MacBook Pro 14"', 'Apple Inc.', 'Issue', 'Pending', 'Today', 'Sep 25, 2023'],
    ['#REQ-8744', 'Dell Monitor', 'Dell Technologies', 'Replacement', 'Approved', '12 Sep 2023', 'Tuesday'],
    ['#REQ-8612', 'Headphones', 'Sony Corporation', 'Return', 'Completed', '05 Aug 2023', 'Saturday'],
  ]

  return (
    <div className="employee-page assets-page assets-page-list assets-page-requests">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-asset-requests" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar">
            <div>
              <h1>My Requests</h1>
            </div>
            <div className="assets-page-list-tools">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-icon-btn" aria-label="Settings">*</button>
              <div className="assets-page-list-profile">
                <div>
                  <strong>{displayName}</strong>
                  <span>Product Designer</span>
                </div>
                <button type="button" className="assets-avatar" aria-label="Profile">{userInitial}</button>
              </div>
            </div>
          </header>

          <div className="assets-breadcrumb">My Assets &gt; <strong>Requests</strong></div>

          <section className="assets-list-head">
            <div>
              <h2>My Requests</h2>
              <p>Track and manage your asset requests</p>
            </div>
          </section>

          <section className="assets-table-card assets-requests-toolbar-card">
            <div className="assets-requests-toolbar">
              <label className="assets-search-field">
                <span className="assets-search-glyph" aria-hidden="true"></span>
                <input type="text" placeholder="Search by REQ ID or Asset..." />
              </label>
              <div className="assets-request-chip-row">
                <button type="button" className="assets-request-chip active">All</button>
                <button type="button" className="assets-request-chip">Pending</button>
                <button type="button" className="assets-request-chip">In Progress</button>
                <button type="button" className="assets-request-chip">Approved</button>
                <button type="button" className="assets-request-chip">Rejected</button>
                <button type="button" className="assets-request-chip">Completed</button>
              </div>
              <button type="button" className="assets-request-sort-btn">Newest First</button>
              <button type="button" className="assets-primary-btn assets-request-new-btn">+ New Request</button>
            </div>
          </section>

          <section className="assets-table-card assets-all-table-card">
            <div className="assets-card-heading">
              <div>
                <h2>Request History</h2>
                <p>All submitted asset requests and their current status</p>
              </div>
              <span className="assets-request-total-pill">10 Total</span>
            </div>

            <div className="assets-table-wrap">
              <table className="assets-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Asset Name</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map(([id, assetName, brand, type, status, date, day]) => (
                    <tr key={id}>
                      <td className="assets-request-id-cell">{id}</td>
                      <td>
                        <div className="assets-name-cell">
                          <span className="assets-device-icon small">{assetName[0]}</span>
                          <div>
                            <strong>{assetName}</strong>
                            <small>{brand}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="assets-request-type-cell">
                          <strong>{type}</strong>
                        </div>
                      </td>
                      <td><span className={`assets-status-pill status-${status.toLowerCase()}`}>{status}</span></td>
                      <td>
                        <div className="assets-request-date-cell">
                          <strong>{date}</strong>
                          <small>{day}</small>
                        </div>
                      </td>
                      <td><button type="button" className="assets-request-view-btn" onClick={() => _setView('employee-asset-request-detail')}>View Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="assets-table-footer assets-request-footer">
              <span>Showing 1 to 3 of 10 requests</span>
              <div className="assets-pagination">
                <button type="button">Prev</button>
                <button type="button" className="active">1</button>
                <button type="button">2</button>
                <button type="button">3</button>
                <button type="button">...</button>
                <button type="button">10</button>
                <button type="button">Next</button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetDetailsPage() {
  const details = [
    ['Asset Type', 'Laptop'],
    ['Condition', 'Excellent'],
    ['Brand', 'Apple'],
    ['Warranty', 'Until Oct 2024'],
    ['Model', 'MacBook Pro 14" M2'],
    ['Location', 'Remote - NY'],
    ['OS', 'macOS Ventura'],
    ['Assigned By', 'HR Operations'],
  ]
  const history = [
    ['Assigned', '12 Oct 2023'],
    ['Issue Reported', 'None'],
    ['Resolved', 'N/A'],
  ]
  const documents = [
    ['Purchase Invoice', '1.2 MB â€¢ PDF', 'INV'],
    ['Warranty Card', '845 KB â€¢ PDF', 'WAR'],
  ]

  return (
    <div className="employee-page assets-page assets-page-detail">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-assets" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar">
            <div>
              <h1>Asset Details</h1>
              <div className="assets-breadcrumb">My Assets &gt; <strong>MacBook Pro 14"</strong></div>
            </div>
            <div className="assets-topbar-tools">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-avatar" aria-label="Profile">{userInitial}</button>
            </div>
          </header>

          <section className="assets-detail-hero assets-table-card">
            <div className="assets-detail-hero-main">
              <div className="assets-detail-icon">MB</div>
              <div className="assets-detail-copy">
                <div className="assets-detail-title-row">
                  <h2>MacBook Pro 14"</h2>
                  <span className="assets-status-pill status-active">Active</span>
                </div>
                <p>View complete information of your assigned asset</p>
                <div className="assets-detail-meta">
                  <span>Asset ID <strong>AST-9421</strong></span>
                  <span>Serial <strong>C02XG4JQJH5</strong></span>
                  <span>Assigned <strong>12 Oct 2023</strong></span>
                </div>
              </div>
            </div>
            <div className="assets-detail-actions">
              <button type="button" className="assets-secondary-btn">Report Issue</button>
              <button type="button" className="assets-primary-btn" onClick={() => _setView('employee-asset-return-request')}>Request Return</button>
            </div>
          </section>

          <section className="assets-detail-grid">
            <article className="assets-table-card assets-detail-card">
              <h3>Asset Information</h3>
              <div className="assets-info-grid">
                {details.map(([label, value]) => (
                  <div className="assets-info-item" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </article>

            <article className="assets-table-card assets-detail-card assets-history-card">
              <h3>Assignment History</h3>
              <div className="assets-history-list">
                {history.map(([label, value]) => (
                  <div className="assets-history-item" key={label}>
                    <div className="assets-history-label">
                      <span className="assets-history-dot"></span>
                      <strong>{label}</strong>
                    </div>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="assets-detail-docs assets-table-card">
            <h3>Related Documents</h3>
            <div className="assets-docs-grid">
              {documents.map(([name, meta, code]) => (
                <article className="assets-doc-card" key={name}>
                  <div className="assets-doc-badge">{code}</div>
                  <div className="assets-doc-copy">
                    <strong>{name}</strong>
                    <span>{meta}</span>
                  </div>
                  <button type="button" className="assets-doc-download">â†“</button>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetRequestDetailPage() {
  const progress = [
    ['Submitted', 'Today â€” Sep 25, 2023', 'Request successfully submitted and logged.', 'Completed', 'green'],
    ['In Progress', 'Under review by IT Support', 'Awaiting team assignment and assessment.', 'Waiting', 'blue'],
    ['Approved / Rejected', 'Awaiting manager decision', 'Request outcome not yet determined.', 'Pending', 'slate'],
    ['Completed', 'Request fully resolved', 'Issue closure confirmation pending.', 'Pending', 'slate'],
  ]

  return (
    <div className="employee-page assets-page assets-page-request-detail">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-asset-requests" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar assets-request-detail-topbar">
            <div>
              <h1>Request Details</h1>
              <p>Track progress of your asset request</p>
              <div className="assets-breadcrumb">My Assets &gt; Requests &gt; <strong>REQ-8821</strong></div>
            </div>
            <div className="assets-topbar-tools">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-icon-btn" aria-label="Settings">*</button>
              <button type="button" className="assets-avatar" aria-label="Profile">{userInitial}</button>
            </div>
          </header>

          <section className="assets-request-detail-layout">
            <div className="assets-request-detail-main">
              <article className="assets-table-card assets-request-overview-card">
                <div className="assets-request-overview-head">
                  <div className="assets-request-overview-asset">
                    <div className="assets-device-icon small">M</div>
                    <div>
                      <strong>MacBook Pro 14"</strong>
                      <span>Apple Inc.</span>
                    </div>
                  </div>
                  <span className="assets-status-pill status-pending">Pending</span>
                </div>

                <div className="assets-request-overview-grid">
                  <div className="assets-request-overview-item">
                    <span>Request ID</span>
                    <strong>#REQ-8821</strong>
                  </div>
                  <div className="assets-request-overview-item">
                    <span>Request Type</span>
                    <strong>Issue</strong>
                  </div>
                  <div className="assets-request-overview-item">
                    <span>Asset Name</span>
                    <strong>MacBook Pro 14"</strong>
                  </div>
                  <div className="assets-request-overview-item">
                    <span>Submitted Date</span>
                    <strong>Today â€” Sep 25, 2023</strong>
                  </div>
                </div>
              </article>

              <article className="assets-table-card assets-request-body-card">
                <div className="assets-request-body-head">
                  <h3>Request Details</h3>
                </div>

                <div className="assets-request-body-grid">
                  <div className="assets-request-body-item full">
                    <span>Issue Description</span>
                    <div className="assets-request-body-box">Screen flickering problem</div>
                  </div>
                  <div className="assets-request-body-item">
                    <span>Assigned Team</span>
                    <div className="assets-request-body-box accent-blue">IT Support</div>
                  </div>
                  <div className="assets-request-body-item">
                    <span>Priority</span>
                    <div className="assets-request-body-box accent-amber">Medium</div>
                  </div>
                </div>

                <div className="assets-request-detail-actions">
                  <button type="button" className="assets-secondary-btn">Cancel Request</button>
                  <button type="button" className="assets-secondary-btn" onClick={() => _setView('employee-asset-return-request')}>Edit Request</button>
                  <button type="button" className="assets-primary-btn" onClick={() => _setView('employee-asset-requests')}>Back to Requests</button>
                </div>
              </article>
            </div>

            <aside className="assets-request-progress-card assets-table-card">
              <h3>Request Progress</h3>
              <p>Live status of your request</p>

              <div className="assets-request-progress-list">
                {progress.map(([title, meta, text, tag, tone], index) => (
                  <div className={`assets-request-progress-item ${tone}`} key={title}>
                    <div className="assets-request-progress-line" aria-hidden="true">
                      <span className={`assets-request-progress-dot ${tone} ${index < 2 ? 'filled' : ''}`}></span>
                    </div>
                    <div className="assets-request-progress-copy">
                      <div className="assets-request-progress-row">
                        <strong>{title}</strong>
                        <span className={`assets-request-progress-tag ${tone}`}>{tag}</span>
                      </div>
                      <span>{meta}</span>
                      <p>{text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="assets-request-progress-note">
                <strong>Your request is currently awaiting review.</strong>
                <p>Youâ€™ll be notified once the status changes.</p>
              </div>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAnnouncementsPage() {
  const stats = ANNOUNCEMENT_STATS
  const announcements = [
    ['Upcoming Labor Day Holiday Notice', 'ACTIVE', 'POLICY UPDATE', 'Dear Team, please be informed that the office will be closed on Monday, September 7th in observance of Labor Day. Normal operations will resume on Tuesday. Thank you! - HR Team', 'Labor_Day_Notice_2026.pdf', '245 KB', 'Aug 28, 2026 â€¢ 10:30 AM', 'HR Department', '184 Views', true],
    ['Quarterly Town Hall: Q3 Vision & Strategy', 'SCHEDULED', 'EVENT', 'Scheduled: Sept 1, 2026', '', '', 'Sept 1, 2026', 'Alex Carter', '0', false],
    ['New Security Protocol for Remote Access', 'ACTIVE', 'IT ALERT', 'Security changes for remote access are now in effect for all employees.', '', '', 'Aug 24, 2026', 'IT Support', '245', false],
  ]
  const activity = [
    ['Labor Day notice published', '2 hours ago â€¢ Alex Carter', 'blue'],
    ['Q3 Town Hall scheduled', '5 hours ago â€¢ Events Team', 'amber'],
    ['Safety guide draft updated', 'Yesterday â€¢ IT Support', 'slate'],
  ]

  return (
    <div className="employee-page assets-page assets-page-announcements">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-announcements" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar announcements-topbar">
            <label className="announcements-search-bar">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder="Search announcements..." />
            </label>
            <div className="announcements-topbar-actions">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-primary-btn announcements-create-btn" onClick={() => _setView('employee-announcements-create')}>+ Create Announcement</button>
            </div>
          </header>

          <section className="announcements-layout">
            <div className="announcements-main">
              <section className="announcements-page-head">
                <h1>Announcements</h1>
                <p>Manage internal communications and company-wide updates.</p>
              </section>

              <section className="announcements-stats-grid">
                {stats.map((stat) => (
                  <article className={`assets-table-card announcements-stat-card${_announcementStatClass(stat, 'all')}`} key={stat.id}>
                    <span className={`announcements-stat-icon ${stat.tone}`}>
                      <span className="announcements-stat-icon-core"></span>
                    </span>
                    <div>
                      <small>{stat.label}</small>
                      <strong>{stat.value}</strong>
                    </div>
                  </article>
                ))}
              </section>

              <section className="announcements-tabs-row">
                {_renderAnnouncementTabs('all', _setView, { includeDrafts: true })}
                <button type="button" className="assets-inline-link">View Analytics</button>
              </section>

              <section className="announcements-filters-row">
                <label className="assets-search-field">
                  <span className="assets-search-glyph" aria-hidden="true"></span>
                  <input type="text" placeholder="Search by title..." />
                </label>
                <select defaultValue="All Types">
                  <option>All Types</option>
                </select>
                <select defaultValue="All Categories">
                  <option>All Categories</option>
                </select>
                <button type="button" className="assets-filter-btn">Filter</button>
                <button type="button" className="assets-filter-btn">Sort: Latest First</button>
              </section>

              <section className="announcements-list-wrap">
                {announcements.map(([title, status, tag, body, fileName, fileMeta, metaDate, author, views, featured], index) => (
                  <article className={`assets-table-card announcement-card ${featured ? 'featured' : 'compact'}`} key={title}>
                    <div className={`announcement-card-shell ${featured ? 'featured' : 'compact'}`}>
                    {!featured ? <span className={`announcement-row-icon ${tag.toLowerCase().replace(/[^a-z]+/g, '-')}`}></span> : null}
                    <div className="announcement-card-body">
                    <div className="announcement-card-head">
                      <div>
                        <h3>{title}</h3>
                        <div className="announcement-tags">
                          <span className={`announcement-status ${status.toLowerCase()}`}>{status}</span>
                          <span className="announcement-label">{tag}</span>
                        </div>
                      </div>
                      <button type="button" className="announcement-menu-btn">â€¢â€¢â€¢</button>
                    </div>
                    <p>{body}</p>
                    {fileName ? (
                      <div className="announcement-file">
                        <div>
                          <strong>{fileName}</strong>
                          <span>{fileMeta}</span>
                        </div>
                        <button type="button">â†“</button>
                      </div>
                    ) : null}
                    <div className="announcement-meta">
                      <span>{metaDate}</span>
                      <span>{author}</span>
                      <span className="announcement-meta-views">{views} Views</span>
                    </div>
                    </div>
                    </div>
                    {index === 0 ? (
                      <div className="announcement-menu-popover">
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="m10 2.9 2.18 4.43 4.89.71-3.53 3.44.83 4.87L10 14.1l-4.37 2.3.84-4.87L2.94 8.04l4.88-.71L10 2.9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Star
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5.3 3.4h9.4v13l-4.7-3.4-4.7 3.4v-13Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Save
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M7.1 9.2 12.6 5.9M7.1 10.8l5.5 3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <circle cx="5.4" cy="10" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="4.6" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="15.4" r="2.4" fill="currentColor" />
                            </svg>
                          </span>
                          Share
                        </button>
                        <button type="button" className="danger">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5 3.2v13.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <path d="M5.8 4.7c1.4-.9 2.7-.9 4.1-.2 1.5.7 2.8.7 4.3-.2v6.4c-1.5.9-2.8.9-4.3.2-1.4-.7-2.7-.7-4.1.2V4.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Report
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </section>
              <footer className="announcements-footer">
                <span>Showing 1 to 5 of 24 announcements</span>
                <div className="announcements-pagination">
                  <button type="button" className="active">1</button>
                  <button type="button">2</button>
                  <button type="button">3</button>
                  <button type="button">...</button>
                  <button type="button">5</button>
                </div>
              </footer>
            </div>

            <aside className="announcements-side">
              <article className="assets-table-card announcements-side-card">
                <h3>Announcement Overview</h3>
                <div className="announcements-donut">
                  <div className="announcements-donut-ring">
                    <strong>24</strong>
                    <span>Total</span>
                  </div>
                </div>
                <div className="announcements-legend">
                  <span><i className="blue"></i>Active</span>
                  <span><i className="slate"></i>Expired</span>
                  <span><i className="amber"></i>Scheduled</span>
                  <span><i className="violet"></i>Drafts</span>
                </div>
              </article>

              <article className="assets-table-card announcements-side-card">
                <h3>Top Performing</h3>
                <div className="announcements-ranking">
                  <div><em>1</em><span>Annual bonus announcement</span><strong>1,245</strong></div>
                  <div><em>2</em><span>New health insurance policy</span><strong>892</strong></div>
                  <div><em>3</em><span>Office move roadmap</span><strong>640</strong></div>
                </div>
              </article>

              <article className="assets-table-card announcements-side-card">
                <h3>Recent Activity</h3>
                <div className="announcements-activity">
                  {activity.map(([title, meta, tone]) => (
                    <div key={title}>
                      <span className={`dot ${tone}`}></span>
                      <div>
                        <strong>{title}</strong>
                        <small>{meta}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
              <article className="assets-table-card announcements-side-card">
                <h3>Quick Actions</h3>
                <div className="announcements-quick-actions">
                  {[
                    ['create', 'Create Announcement'],
                    ['document', 'Schedule Post'],
                    ['settings', 'Download Report'],
                    ['analytics', 'Open Analytics'],
                  ].map(([icon, item]) => (
                      <button type="button" key={item} aria-label={item} onClick={() => item === 'Create Announcement' ? _setView('employee-announcements-create') : undefined}>
                        <span className={`quick-action-icon ${icon}`}></span>
                      </button>
                  ))}
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAnnouncementsDashboardFigmaPage() {
  const stats = ANNOUNCEMENT_STATS
  const announcements = [
    {
      title: 'Upcoming Labor Day Holiday Notice',
      status: 'ACTIVE',
      tag: 'POLICY UPDATE',
      body: 'Dear Team, please be informed that the office will be closed on Monday, September 7th in observance of Labor Day. Normal operations will resume on Tuesday.',
      signoff: 'Thank you! - HR Team',
      fileName: 'Labor_Day_Notice_2026.pdf',
      fileMeta: '245 KB',
      metaDate: 'Aug 28, 2026',
      metaTime: '10:30 AM',
      author: 'HR Department',
      views: '184 Views',
      featured: true,
    },
    {
      title: 'Quarterly Town Hall: Q3 Vision & Strategy',
      status: 'SCHEDULED',
      tag: 'EVENT',
      body: 'Scheduled: Sept 1, 2026',
      metaDate: 'Scheduled: Sept 1, 2026',
      author: 'Alex Carter',
      views: '0',
      tone: 'event',
    },
    {
      title: 'New Security Protocol for Remote Access',
      status: 'ACTIVE',
      tag: 'IT ALERT',
      body: 'Security changes for remote access are now in effect for all employees.',
      metaDate: 'Aug 24, 2026',
      author: 'IT Support',
      views: '245',
      tone: 'it-alert',
    },
  ]
  const activity = [
    ['Labor Day notice published', '2 hours ago â€¢ Alex Carter', 'blue'],
    ['Q3 Town Hall scheduled', '5 hours ago â€¢ Events Team', 'amber'],
    ['Safety guide draft updated', 'Yesterday â€¢ IT Support', 'slate'],
  ]
  const topPerformers = [
    ['Annual Bonus', '1,245'],
    ['New Health Insurance Policy', '892'],
    ['Office Move Roadmap', '640'],
  ]

  return (
    <div className="employee-page assets-page assets-page-announcements announcements-dashboard-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-announcements" setView={_setView} />
        <main className="employee-main assets-main announcements-dashboard-main">
          <header className="assets-topbar announcements-topbar announcements-dashboard-topbar">
            <label className="announcements-search-bar dashboard-search-bar">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder="Search announcements..." />
            </label>
            <div className="announcements-topbar-actions dashboard-topbar-actions">
              <button type="button" className="assets-icon-btn dashboard-bell-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-primary-btn announcements-create-btn dashboard-create-btn" onClick={() => _setView('employee-announcements-create')}>+ Create Announcement</button>
            </div>
          </header>

          <section className="announcements-layout dashboard-announcements-layout">
            <div className="announcements-main dashboard-announcements-main">
              <section className="announcements-page-head dashboard-announcements-head">
                <h1>Announcements</h1>
                <p>Manage internal communications and company-wide updates.</p>
              </section>

              <section className="announcements-stats-grid dashboard-stats-grid">
                {stats.map((stat) => (
                  <article className={`assets-table-card announcements-stat-card dashboard-stat-card${_announcementStatClass(stat, 'all')}`} key={stat.id}>
                    <span className={`announcements-stat-icon ${stat.tone}`}>
                      <span className="announcements-stat-icon-core"></span>
                    </span>
                    <div>
                      <small>{stat.label}</small>
                      <strong>{stat.value}</strong>
                    </div>
                  </article>
                ))}
              </section>

              <section className="announcements-tabs-row dashboard-tabs-row">
                {_renderAnnouncementTabs('all', _setView, { includeDrafts: true })}
                <button type="button" className="assets-inline-link dashboard-analytics-link">View Analytics</button>
              </section>

              <section className="announcements-filters-row dashboard-filters-row">
                <label className="assets-search-field dashboard-search-field">
                  <span className="assets-search-glyph" aria-hidden="true"></span>
                  <input type="text" placeholder="Search by title..." />
                </label>
                <select defaultValue="All Types">
                  <option>All Types</option>
                </select>
                <select defaultValue="All Categories">
                  <option>All Categories</option>
                </select>
                <button type="button" className="assets-filter-btn">Filter</button>
                <button type="button" className="assets-filter-btn">Sort: Latest First</button>
              </section>

              <section className="announcements-list-wrap dashboard-announcements-list">
                {announcements.map((item, index) => (
                  <article className={`assets-table-card announcement-card dashboard-announcement-card ${item.featured ? 'featured dashboard-featured-card' : 'compact dashboard-compact-card'}`} key={item.title}>
                    <div className={`announcement-card-shell ${item.featured ? 'featured' : 'compact'}`}>
                      {!item.featured ? <span className={`announcement-row-icon ${item.tone || item.tag.toLowerCase().replace(/[^a-z]+/g, '-')}`}></span> : null}
                      <div className="announcement-card-body">
                        <div className="announcement-card-head dashboard-announcement-head">
                          <div>
                            <h3>{item.title}</h3>
                            <div className="announcement-tags dashboard-announcement-tags">
                              <span className={`announcement-status ${item.status.toLowerCase()}`}>{item.status}</span>
                              <span className="announcement-label">{item.tag}</span>
                            </div>
                          </div>
                          <button type="button" className="announcement-menu-btn"><span></span><span></span><span></span></button>
                        </div>
                        <p>{item.body}</p>
                        {item.signoff ? <p className="announcement-signoff">{item.signoff}</p> : null}
                        {item.fileName ? (
                          <div className="announcement-file dashboard-announcement-file">
                            <span className="announcement-file-badge">PDF</span>
                            <div className="announcement-file-copy">
                              <strong>{item.fileName}</strong>
                              <span>{item.fileMeta}</span>
                            </div>
                            <button type="button" className="announcement-file-download" aria-label="Download attachment">
                              <span className="announcement-file-download-icon"></span>
                            </button>
                          </div>
                        ) : null}
                        <div className="announcement-meta dashboard-announcement-meta">
                          <span>{item.metaDate}{item.metaTime ? ` â€¢ ${item.metaTime}` : ''}</span>
                          <span>{item.author}</span>
                          <span className="announcement-meta-views">{item.views}</span>
                        </div>
                      </div>
                    </div>
                    {index === 0 ? (
                      <div className="announcement-menu-popover dashboard-menu-popover">
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="m10 2.9 2.18 4.43 4.89.71-3.53 3.44.83 4.87L10 14.1l-4.37 2.3.84-4.87L2.94 8.04l4.88-.71L10 2.9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Star
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5.3 3.4h9.4v13l-4.7-3.4-4.7 3.4v-13Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Save
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M7.1 9.2 12.6 5.9M7.1 10.8l5.5 3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <circle cx="5.4" cy="10" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="4.6" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="15.4" r="2.4" fill="currentColor" />
                            </svg>
                          </span>
                          Share
                        </button>
                        <button type="button" className="danger">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5 3.2v13.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <path d="M5.8 4.7c1.4-.9 2.7-.9 4.1-.2 1.5.7 2.8.7 4.3-.2v6.4c-1.5.9-2.8.9-4.3.2-1.4-.7-2.7-.7-4.1.2V4.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Report
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </section>
              <footer className="announcements-footer dashboard-announcements-footer">
                <span>Showing 1 to 5 of 24 announcements</span>
                <div className="announcements-pagination">
                  <button type="button" className="active">1</button>
                  <button type="button">2</button>
                  <button type="button">3</button>
                  <button type="button">...</button>
                  <button type="button">5</button>
                </div>
              </footer>
            </div>

            <aside className="announcements-side dashboard-announcements-side">
              <article className="assets-table-card announcements-side-card dashboard-side-card">
                <h3>Announcement Overview</h3>
                <div className="announcements-donut">
                  <div className="announcements-donut-ring">
                    <strong>24</strong>
                    <span>24 Total</span>
                  </div>
                </div>
                <div className="announcements-legend dashboard-overview-legend">
                  <span><i className="blue"></i>Active</span>
                  <span><i className="violet"></i>Drafts</span>
                  <span><i className="slate"></i>Expired</span>
                  <span><i className="amber"></i>Scheduled</span>
                </div>
              </article>

              <article className="assets-table-card announcements-side-card dashboard-side-card">
                <h3>Top Performing</h3>
                <div className="announcements-ranking">
                  {topPerformers.map(([label, value], index) => (
                    <div key={label}><em>{index + 1}</em><span>{label}</span><strong>{value}</strong></div>
                  ))}
                </div>
              </article>

              <article className="assets-table-card announcements-side-card dashboard-side-card">
                <h3>Recent Activity</h3>
                <div className="announcements-activity">
                  {activity.map(([title, meta, tone]) => (
                    <div key={title}>
                      <span className={`dot ${tone}`}></span>
                      <div>
                        <strong>{title}</strong>
                        <small>{meta}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
              <article className="assets-table-card announcements-side-card dashboard-side-card">
                <h3>Quick Actions</h3>
                <div className="announcements-quick-actions">
                  {[
                    ['create', 'Create Announcement'],
                    ['document', 'Schedule Post'],
                    ['settings', 'Download Report'],
                    ['analytics', 'Open Analytics'],
                  ].map(([icon, item]) => (
                    <button type="button" key={item} aria-label={item} onClick={() => item === 'Create Announcement' ? _setView('employee-announcements-create') : undefined}>
                      <span className={`quick-action-icon ${icon}`}></span>
                    </button>
                  ))}
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAnnouncementsActivePage() {
  const stats = ANNOUNCEMENT_STATS
  const activeAnnouncements = [
    {
      title: 'Upcoming Labor Day Holiday Notice',
      status: 'ACTIVE',
      tag: 'POLICY UPDATE',
      emphasis: 'IMPORTANT',
      body: 'Dear Team, please be informed that our office will remain closed on Monday, September 7th, 2026, in observance of Labor Day. Regular operations will resume on Tuesday, September 8th. We hope everyone takes this time to rest and recharge with family and friends. Stay safe and enjoy the long weekend!',
      signoff: 'Thank you! - HR Team',
      fileName: 'Labor_Day_Notice_2026.pdf',
      fileMeta: '245 KB',
      metaDate: 'May 25, 2026 â€¢ 09:30 AM',
      author: 'Alex Carter',
      views: '184',
      reach: 'Reach: 1,248 / 1,600 employees',
      featured: true,
    },
    {
      title: 'New Project Management Tool Rollout',
      status: 'ACTIVE',
      tag: 'TECHNOLOGY',
      body: 'We are excited to announce the transition to Atlas Flow starting next Monday. Team leads will receive migration details and training materials by end of day.',
      metaDate: 'May 22, 2026 â€¢ 11:15 AM',
      author: 'David Wilson',
      views: '92',
      featured: false,
    },
  ]
  const recentActivity = [
    ['New Payroll Policy Update', '2 hours ago'],
    ['Health Insurance Renewal', '5 hours ago'],
    ['Summer Performance Awards', 'Yesterday'],
  ]

  return (
    <div className="employee-page assets-page assets-page-announcements active-announcements-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-announcements" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar announcements-topbar">
            <label className="announcements-search-bar">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder="Search active announcements..." />
            </label>
            <div className="announcements-topbar-actions">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-primary-btn announcements-create-btn" onClick={() => _setView('employee-announcements-create')}>+ Create Announcement</button>
            </div>
          </header>

          <section className="announcements-layout active-announcements-layout">
            <div className="announcements-main">
              <section className="announcements-page-head">
                <h1>Announcements</h1>
                <p>Manage internal communications and company-wide updates.</p>
              </section>

              <section className="announcements-stats-grid">
                {stats.map((stat) => (
                  <article className={`assets-table-card announcements-stat-card${_announcementStatClass(stat, 'active')}`} key={stat.id}>
                    <span className={`announcements-stat-icon ${stat.tone}`}>
                      <span className="announcements-stat-icon-core"></span>
                    </span>
                    <div>
                      <small>{stat.label}</small>
                      <strong>{stat.value}</strong>
                    </div>
                  </article>
                ))}
              </section>

              <section className="announcements-tabs-row active-announcements-tabs-row">
                {_renderAnnouncementTabs('active', _setView, { boxed: true })}
              </section>

              <section className="announcements-filters-row active-announcements-filters">
                <label className="assets-search-field">
                  <span className="assets-search-glyph" aria-hidden="true"></span>
                  <input type="text" placeholder="Search by title or category..." />
                </label>
                <span className="active-announcements-count">Showing 1 to 5 of 12 active announcements</span>
                <button type="button" className="assets-filter-btn">Filter</button>
                <button type="button" className="assets-filter-btn">Latest First</button>
              </section>

              <section className="announcements-list-wrap active-announcements-list">
                {activeAnnouncements.map((item, index) => (
                  <article className={`assets-table-card announcement-card ${item.featured ? 'featured active-featured' : 'compact active-compact'}`} key={item.title}>
                    <div className={`announcement-card-shell ${item.featured ? 'featured' : 'compact'}`}>
                      {!item.featured ? <span className={`announcement-row-icon ${item.tag.toLowerCase().replace(/[^a-z]+/g, '-')}`}></span> : null}
                      <div className="announcement-card-body">
                        <div className="announcement-card-head">
                          <div>
                            <h3>{item.title}</h3>
                            <div className="announcement-tags">
                              <span className={`announcement-status ${item.status.toLowerCase()}`}>{item.status}</span>
                              <span className="announcement-label">{item.tag}</span>
                              {item.emphasis ? <span className="announcement-label danger">{item.emphasis}</span> : null}
                            </div>
                          </div>
                          <button type="button" className="announcement-menu-btn">â€¢â€¢â€¢</button>
                        </div>
                        <p>{item.body}</p>
                        {item.signoff ? <p className="announcement-signoff">{item.signoff}</p> : null}
                        {item.fileName ? (
                          <div className="announcement-file active-announcement-file">
                            <div>
                              <strong>{item.fileName}</strong>
                              <span>{item.fileMeta}</span>
                            </div>
                            <button type="button">â†“</button>
                          </div>
                        ) : null}
                        <div className="announcement-meta">
                          <span>{item.metaDate}</span>
                          <span>{item.author}</span>
                          <span className="announcement-meta-views">{item.views}</span>
                        </div>
                      </div>
                    </div>
                    {index === 0 ? (
                      <div className="announcement-menu-popover">
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="m10 2.9 2.18 4.43 4.89.71-3.53 3.44.83 4.87L10 14.1l-4.37 2.3.84-4.87L2.94 8.04l4.88-.71L10 2.9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Star
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5.3 3.4h9.4v13l-4.7-3.4-4.7 3.4v-13Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Save
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M7.1 9.2 12.6 5.9M7.1 10.8l5.5 3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <circle cx="5.4" cy="10" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="4.6" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="15.4" r="2.4" fill="currentColor" />
                            </svg>
                          </span>
                          Share
                        </button>
                        <button type="button" className="danger">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5 3.2v13.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <path d="M5.8 4.7c1.4-.9 2.7-.9 4.1-.2 1.5.7 2.8.7 4.3-.2v6.4c-1.5.9-2.8.9-4.3.2-1.4-.7-2.7-.7-4.1.2V4.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Report
                        </button>
                      </div>
                    ) : null}
                    {item.reach ? <div className="active-announcement-reach">{item.reach}</div> : null}
                  </article>
                ))}
              </section>
            </div>

            <aside className="announcements-side active-announcements-side">
              <article className="assets-table-card announcements-side-card active-insights-card">
                <h3>Active Insights</h3>
                <div className="active-insights-metrics">
                  <div><span>Active Announcements</span><strong>12</strong></div>
                  <div><span>Active Since</span><strong>3 Apr 2026</strong></div>
                  <div><span>Total Reach</span><strong>4,852</strong></div>
                </div>
                <div className="active-now-card">
                  <small>MOST ACTIVE NOW</small>
                  <strong>Office Closed on Labor Day</strong>
                  <span>Active since 3 Apr 2026</span>
                  <div className="active-now-progress">
                    <span></span>
                  </div>
                  <p>Reach: 1,248 / 1,600 employees</p>
                </div>
              </article>

              <article className="assets-table-card announcements-side-card recent-active-card">
                <h3>Recently Active</h3>
                <div className="recent-active-list">
                  {recentActivity.map(([title, meta]) => (
                    <div key={title}>
                      <span className="recent-active-icon"></span>
                      <div>
                        <strong>{title}</strong>
                        <small>{meta}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAnnouncementsScheduledPage() {
  const stats = ANNOUNCEMENT_STATS
  const timeline = [
    ['Today', '1'],
    ['Tomorrow', '0'],
    ['This Week', '1'],
    ['Next Week', '2'],
  ]
  const scheduledAnnouncements = [
    {
      title: 'System Maintenance Notice',
      tag: 'IT Infrastructure',
      scope: 'Scheduled',
      body: 'Please be advised that scheduled system maintenance will occur this weekend. During this time, the primary HR portal and payroll systems will be temporarily unavailable. We apologize for any inconvenience this may cause and appreciate your patience as we work to improve our infrastructure.',
      signoff: 'Thank you! - IT Team',
      fileName: 'Maintenance_Details_2026.pdf',
      fileMeta: '320 KB',
      metaDate: '2 May 2026, 02:00 AM',
      publishIn: 'Publishes in 3 days',
      author: 'David Lee',
      views: '0',
      featured: true,
    },
    {
      title: 'Q2 Townhall Reminder',
      tag: 'Company Wide',
      scope: 'Scheduled',
      metaDate: '5 May 2026, 09:00 AM',
      publishIn: 'Publishes in 6 days',
      author: 'Sarah Jenkins',
      views: '0',
      featured: false,
    },
    {
      title: 'New Health Benefits Enrollment',
      tag: 'HR Updates',
      scope: 'Scheduled',
      metaDate: '10 May 2026, 08:00 AM',
      publishIn: 'Publishes in 11 days',
      author: 'Alex Carter',
      views: '0',
      featured: false,
    },
  ]
  const upcomingSchedule = [
    ['System Maintenance', '2 May, 02:00 AM', true],
    ['Q2 Townhall Reminder', '5 May, 09:00 AM', false],
    ['Benefits Enrollment', '10 May, 08:00 AM', false],
  ]

  return (
    <div className="employee-page assets-page assets-page-announcements scheduled-announcements-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-announcements" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar announcements-topbar">
            <label className="announcements-search-bar">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder="Search..." />
            </label>
            <div className="announcements-topbar-actions">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-primary-btn announcements-create-btn" onClick={() => _setView('employee-announcements-create')}>+ Create Announcement</button>
            </div>
          </header>

          <section className="announcements-layout active-announcements-layout">
            <div className="announcements-main">
              <section className="announcements-page-head">
                <h1>Scheduled Announcements</h1>
              </section>

              <section className="announcements-stats-grid">
                {stats.map((stat) => (
                  <article className={`assets-table-card announcements-stat-card${_announcementStatClass(stat, 'scheduled')}`} key={stat.id}>
                    <span className={`announcements-stat-icon ${stat.tone}`}>
                      <span className="announcements-stat-icon-core"></span>
                    </span>
                    <div>
                      <small>{stat.label}</small>
                      <strong>{stat.value}</strong>
                    </div>
                  </article>
                ))}
              </section>

              <section className="announcements-tabs-row active-announcements-tabs-row">
                {_renderAnnouncementTabs('scheduled', _setView, { boxed: true })}
              </section>

              <section className="announcements-filters-row scheduled-announcements-filters">
                <button type="button" className="scheduled-filter-chip">All</button>
                <button type="button" className="scheduled-filter-chip">Active</button>
                <button type="button" className="scheduled-filter-chip active">Scheduled</button>
                <button type="button" className="scheduled-filter-chip">Expired</button>
                <label className="assets-search-field">
                  <span className="assets-search-glyph" aria-hidden="true"></span>
                  <input type="text" placeholder="Search..." />
                </label>
                <button type="button" className="assets-filter-btn">Upcoming First</button>
                <button type="button" className="assets-filter-btn">1 May - 31 May 2026</button>
              </section>

              <section className="assets-table-card schedule-timeline-card">
                <h3>Schedule Timeline</h3>
                <div className="schedule-timeline-grid">
                  {timeline.map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <div className="scheduled-announcements-count">Showing 1 to 3 of 3 scheduled announcements</div>

              <section className="announcements-list-wrap scheduled-announcements-list">
                {scheduledAnnouncements.map((item) => (
                  <article className={`assets-table-card announcement-card ${item.featured ? 'featured scheduled-featured' : 'compact scheduled-compact'}`} key={item.title}>
                    <div className={`announcement-card-shell ${item.featured ? 'featured' : 'compact'}`}>
                      {!item.featured ? <span className="announcement-row-icon scheduled-dot"></span> : null}
                      <div className="announcement-card-body">
                        <div className="announcement-card-head">
                          <div>
                            <h3>{item.title}</h3>
                            <div className="announcement-tags">
                              <span className="announcement-label scheduled-badge">{item.scope}</span>
                              <span className="announcement-label">{item.tag}</span>
                            </div>
                          </div>
                          <button type="button" className="announcement-menu-btn">â€¢â€¢â€¢</button>
                        </div>
                        {item.body ? <p>{item.body}</p> : null}
                        {item.signoff ? <p className="announcement-signoff">{item.signoff}</p> : null}
                        {item.fileName ? (
                          <div className="announcement-file active-announcement-file">
                            <div>
                              <strong>{item.fileName}</strong>
                              <span>{item.fileMeta}</span>
                            </div>
                            <button type="button">â†“</button>
                          </div>
                        ) : null}
                        <div className="announcement-meta scheduled-announcement-meta">
                          <span>{item.metaDate}</span>
                          <span className="scheduled-publish-note">{item.publishIn}</span>
                          <span>{item.author}</span>
                          <span className="announcement-meta-views">{item.views}</span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            </div>

            <aside className="announcements-side active-announcements-side">
              <article className="assets-table-card announcements-side-card active-insights-card">
                <h3>Scheduling Insights</h3>
                <div className="active-insights-metrics">
                  <div><span>Total Scheduled</span><strong>3</strong></div>
                  <div><span>Next Publish</span><strong>2 May 2026</strong></div>
                  <div><span>Est. Reach</span><strong>--</strong></div>
                  <div><span>Est. Engagement</span><strong>--</strong></div>
                </div>
              </article>

              <article className="assets-table-card announcements-side-card">
                <h3>Upcoming Schedule</h3>
                <div className="upcoming-schedule-list">
                  {upcomingSchedule.map(([title, meta, active]) => (
                    <div key={title} className={active ? 'active' : ''}>
                      <span className="upcoming-schedule-dot"></span>
                      <div>
                        <strong>{title}</strong>
                        <small>{meta}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="assets-table-card schedule-plan-card">
                <span className="schedule-plan-icon">+</span>
                <strong>Plan Ahead</strong>
                <p>Keep your team informed by scheduling announcements in advance.</p>
                <button type="button" className="assets-filter-btn">Schedule Announcement</button>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeAnnouncementsExpiredPage() {
  const stats = ANNOUNCEMENT_STATS
  const summaryCards = [
    ['Expired Announcements', '7', 'Total expired', 'explorer'],
    ['Avg. Visibility', '86%', 'Before expiration', 'visibility'],
    ['Expired This Month', '2', 'Announcements', 'calendar'],
  ]
  const expiredAnnouncements = [
    {
      title: 'Office Closed on Labor Day',
      status: 'EXPIRED',
      tag: 'GENERAL',
      expiry: 'Expired on 1 May 2026',
      body: 'The main corporate office was closed during the Labor Day observance.',
      details: 'Please be informed that the main office remained closed on Monday, May 1, 2026, in observance of Labor Day. All regular operations resumed on Tuesday, May 2. Staff members who were required to support critical services during this period have been credited with compensatory leave.',
      signoff: 'We thank you for the understanding and hope you had a restful holiday. - HR Team',
      fileName: 'Labor_Day_Notice_2026.pdf',
      fileMeta: '245 KB',
      metaDate: '25 Apr 2026',
      author: 'HR Manager',
      views: '184',
      featured: true,
    },
    {
      title: 'Q2 Townhall Meeting',
      status: 'EXPIRED',
      tag: 'EVENT',
      body: 'The quarterly townhall meeting discussed our progress and future vision.',
      expiry: 'Expired on 10 May 2026',
      metaDate: '1 May 2026',
      author: 'IT Team',
      views: '0',
      featured: false,
    },
  ]
  const recentExpired = [
    ['Office Closed on Labor Day', '1 May'],
    ['Q2 Townhall Meeting', '10 May'],
    ['Updated Leave Policy', '27 Apr'],
  ]

  return (
    <div className="employee-page assets-page assets-page-announcements expired-announcements-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-announcements" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar announcements-topbar">
            <label className="announcements-search-bar">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder="Search expired announcements..." />
            </label>
            <div className="announcements-topbar-actions">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-primary-btn announcements-create-btn" onClick={() => _setView('employee-announcements-create')}>+ Create Announcement</button>
            </div>
          </header>

          <section className="announcements-layout active-announcements-layout">
            <div className="announcements-main">
              <section className="announcements-page-head expired-page-head">
                <div>
                  <h1>Announcements Dashboard</h1>
                  <p>Manage and review all past communications and updates.</p>
                </div>
                <button type="button" className="assets-filter-btn">Last 30 Days</button>
              </section>

              <section className="announcements-stats-grid">
                {stats.map((stat) => (
                  <article className={`assets-table-card announcements-stat-card${_announcementStatClass(stat, 'expired')}`} key={stat.id}>
                    <span className={`announcements-stat-icon ${stat.tone}`}>
                      <span className="announcements-stat-icon-core"></span>
                    </span>
                    <div>
                      <small>{stat.label}</small>
                      <strong>{stat.value}</strong>
                    </div>
                  </article>
                ))}
              </section>

              <section className="announcements-tabs-row active-announcements-tabs-row">
                {_renderAnnouncementTabs('expired', _setView, { boxed: true })}
              </section>

              <section className="expired-summary-grid">
                {summaryCards.map(([label, value, note, icon]) => (
                  <article className="assets-table-card expired-summary-card" key={label}>
                    <div>
                      <small>{label}</small>
                      <strong>{value}</strong>
                      <span>{note}</span>
                    </div>
                    <span className={`expired-summary-icon ${icon}`}></span>
                  </article>
                ))}
              </section>

              <section className="announcements-filters-row expired-announcements-filters">
                <span className="scheduled-announcements-count">Showing 1 to 5 of 7 expired announcements</span>
                <label className="assets-search-field">
                  <span className="assets-search-glyph" aria-hidden="true"></span>
                  <input type="text" placeholder="Search..." />
                </label>
                <button type="button" className="assets-filter-btn">Filter</button>
                <select defaultValue="Latest First" className="expired-sort-dropdown">
                  <option>Latest First</option>
                  <option>Oldest First</option>
                  <option>Most Viewed</option>
                </select>
              </section>

              <section className="announcements-list-wrap scheduled-announcements-list">
                {expiredAnnouncements.map((item, index) => (
                  <article className={`assets-table-card announcement-card ${item.featured ? 'featured expired-featured' : 'compact expired-compact'}`} key={item.title}>
                    <div className={`announcement-card-shell ${item.featured ? 'featured' : 'compact'}`}>
                      {!item.featured ? <span className="announcement-row-icon expired-dot"></span> : null}
                      <div className="announcement-card-body">
                        <div className="announcement-card-head">
                          <div>
                            <h3>{item.title}</h3>
                            <div className="announcement-tags">
                              <span className="announcement-label expired-badge">{item.status}</span>
                              <span className="announcement-label">{item.tag}</span>
                              <span className="expired-inline-note">{item.expiry}</span>
                            </div>
                          </div>
                          <button type="button" className="announcement-menu-btn">â€¢â€¢â€¢</button>
                        </div>
                        <p>{item.body}</p>
                        {item.details ? <div className="expired-detail-box"><p>{item.details}</p>{item.signoff ? <p className="announcement-signoff">{item.signoff}</p> : null}</div> : null}
                        {item.fileName ? (
                          <div className="announcement-file active-announcement-file">
                            <div>
                              <strong>{item.fileName}</strong>
                              <span>{item.fileMeta}</span>
                            </div>
                            <button type="button">â†“</button>
                          </div>
                        ) : null}
                        <div className="announcement-meta scheduled-announcement-meta">
                          <span>{item.metaDate}</span>
                          <span>{item.author}</span>
                          <span className="announcement-meta-views">{item.views}</span>
                        </div>
                      </div>
                    </div>
                    {index === 0 ? (
                      <div className="announcement-menu-popover expired-menu-popover">
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="m10 2.9 2.18 4.43 4.89.71-3.53 3.44.83 4.87L10 14.1l-4.37 2.3.84-4.87L2.94 8.04l4.88-.71L10 2.9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Star
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5.3 3.4h9.4v13l-4.7-3.4-4.7 3.4v-13Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Save
                        </button>
                        <button type="button">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M7.1 9.2 12.6 5.9M7.1 10.8l5.5 3.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <circle cx="5.4" cy="10" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="4.6" r="2.4" fill="currentColor" />
                              <circle cx="14.6" cy="15.4" r="2.4" fill="currentColor" />
                            </svg>
                          </span>
                          Share
                        </button>
                        <button type="button" className="danger">
                          <span className="menu-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" fill="none">
                              <path d="M5 3.2v13.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              <path d="M5.8 4.7c1.4-.9 2.7-.9 4.1-.2 1.5.7 2.8.7 4.3-.2v6.4c-1.5.9-2.8.9-4.3.2-1.4-.7-2.7-.7-4.1.2V4.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            </svg>
                          </span>
                          Report
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </section>
            </div>

            <aside className="announcements-side active-announcements-side">
              <article className="assets-table-card announcements-side-card active-insights-card">
                <h3>Expired Insights</h3>
                <div className="active-insights-metrics">
                  <div><span>Total Expired</span><strong>7</strong></div>
                  <div><span>Expired This Month</span><strong>2</strong></div>
                  <div><span>Avg. Visibility</span><strong>86%</strong></div>
                  <div><span>Most Viewed Expired</span><strong>Office Closed on Labor Day</strong></div>
                </div>
              </article>

              <article className="assets-table-card announcements-side-card">
                <h3>Recently Expired</h3>
                <div className="upcoming-schedule-list recent-expired-list">
                  {recentExpired.map(([title, meta]) => (
                    <div key={title}>
                      <span className="upcoming-schedule-dot"></span>
                      <div>
                        <strong>{title}</strong>
                        <small>{meta}</small>
                      </div>
                    </div>
                  ))}
                  <button type="button" className="expired-more-link">4 more announcements</button>
                </div>
              </article>

              <article className="assets-table-card expired-archive-card">
                <span className="expired-archive-icon">+</span>
                <strong>Clear expired announcements?</strong>
                <p>You can archive all expired announcements to keep things organized and clutter-free.</p>
                <button type="button" className="assets-filter-btn">Archive All Expired</button>
              </article>
            </aside>
          </section>
        </main>
      </div>
    </div>
  )
}
function _employeeCreateAnnouncementPage() {
  const audience = [
    ['All Employees', 'Visible to all employees in the organization.', true],
    ['Specific Teams', '', false],
    ['Specific Locations', '', false],
    ['Specific Employees', '', false],
    ['Custom Audience', '', false],
  ]
  const visibilityOptions = [
    ['Show in Announcement Center', true],
    ['Show as Pop-up on Login', false],
    ['Pin to Top of Feed', false],
  ]
  const notifyOptions = [
    ['Web Portal Notification', true],
    ['Mobile App Push', true],
    ['Email Notification', false],
  ]
  const settings = [
    ['Allow Comments', 'Employees can reply to this', false],
    ['Send Read Receipts', 'Track who has viewed', false],
    ['Allow Sharing', 'Enable external sharing link', true],
  ]
  return (
    <div className="employee-page assets-page assets-page-announcements create-announcement-page">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-announcements" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar announcements-topbar create-announcement-topbar">
            <label className="announcements-search-bar">
              <span className="assets-search-glyph" aria-hidden="true"></span>
              <input type="text" placeholder="Search anything..." />
            </label>
            <div className="announcements-topbar-actions">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-icon-btn" aria-label="Help">?</button>
              <button type="button" className="assets-filter-btn">Save as Draft</button>
              <button type="button" className="assets-primary-btn">Review & Publish</button>
            </div>
          </header>

          <div className="create-announcement-content">
            <div className="assets-breadcrumb create-announcement-breadcrumb">
              <span>Announcements</span>
              <span className="create-announcement-breadcrumb-separator" aria-hidden="true">â€º</span>
              <strong>Create Announcement</strong>
            </div>
            <section className="create-announcement-head">
              <button type="button" className="create-back-btn" onClick={() => _setView('employee-announcements')} aria-label="Back to announcements">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M11.667 4.167 5.833 10l5.834 5.833" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M6.667 10h7.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                </svg>
              </button>
              <div className="create-announcement-title-block">
                <h1>Create Announcement</h1>
              </div>
            </section>

            <section className="create-announcement-layout">
              <div className="create-announcement-main">
                <article className="assets-table-card create-form-card">
                  <h2>Basic Information</h2>
                  <div className="create-form-grid single">
                    <label>
                      <span>Announcement Title *</span>
                      <input type="text" placeholder="E.g., Q3 Company Townhall Meeting" />
                      <small>0/150</small>
                    </label>
                  </div>
                  <div className="create-form-grid two">
                    <label>
                      <span>Type *</span>
                      <select defaultValue="Select type">
                        <option>Select type</option>
                      </select>
                    </label>
                    <label>
                      <span>Category *</span>
                      <select defaultValue="Select category">
                        <option>Select category</option>
                      </select>
                    </label>
                  </div>
                  <div className="create-form-grid three">
                    <label>
                      <span>Priority</span>
                      <select defaultValue="Normal">
                        <option>Normal</option>
                      </select>
                    </label>
                    <label>
                      <span>Created By (Team)</span>
                      <select defaultValue="Human Resources">
                        <option>Human Resources</option>
                      </select>
                    </label>
                    <label>
                      <span>Created By (User)</span>
                      <input type="text" value="Alex Carter" readOnly />
                    </label>
                  </div>
                  <div className="create-form-grid single">
                    <label>
                      <span>Tags <em>(Optional)</em></span>
                      <div className="create-tag-field">
                        <span className="create-tag-chip">Townhall Ã—</span>
                        <input type="text" placeholder="Press Enter to add tags..." />
                      </div>
                    </label>
                  </div>
                </article>

                <article className="assets-table-card create-form-card">
                  <h2>Content</h2>
                  <label className="create-editor-label">
                    <span>Message *</span>
                    <div className="create-editor-card">
                      <div className="create-editor-toolbar">
                        <button type="button">Paragraph</button>
                        <button type="button">B</button>
                        <button type="button">I</button>
                        <button type="button">U</button>
                        <button type="button">S</button>
                        <button type="button">â€¢</button>
                        <button type="button">1.</button>
                        <button type="button">â‰¡</button>
                        <button type="button">âŸ·</button>
                        <button type="button">ðŸ”—</button>
                        <button type="button">ðŸ–¼</button>
                        <button type="button">ðŸ“Ž</button>
                        <button type="button">â†¶</button>
                        <button type="button">â†·</button>
                      </div>
                      <textarea placeholder="Write your announcement message here..."></textarea>
                      <small>0 words</small>
                    </div>
                  </label>

                  <div className="create-attachments">
                    <span>Attachments</span>
                    <div className="create-upload-box">
                      <div className="create-upload-icon"></div>
                      <strong>Drag and drop files here, or click to browse</strong>
                      <small>Supported formats: PDF, DOCX, JPG, PNG (Max 10MB)</small>
                    </div>
                  </div>
                </article>

                <article className="assets-table-card create-form-card">
                  <h2>Scheduling</h2>
                  <div className="create-radio-row">
                    <label><input type="radio" name="publish-on" defaultChecked /> Immediately</label>
                    <label><input type="radio" name="publish-on" /> Schedule for later</label>
                  </div>
                  <div className="create-form-grid single">
                    <label>
                      <span>Publish On</span>
                      <input type="text" value="29 Apr 2026, 09:30 AM" readOnly />
                    </label>
                  </div>
                  <div className="create-toggle-row">
                    <div>
                      <span>Set Expiry Date</span>
                      <small>Announcement will be automatically archived after this date</small>
                    </div>
                    <label className="create-switch">
                      <input type="checkbox" defaultChecked />
                      <span></span>
                    </label>
                  </div>
                  <div className="create-form-grid single">
                    <label>
                      <input type="text" value="6 May 2026, 11:59 PM" readOnly />
                    </label>
                  </div>
                  <div className="create-form-grid single">
                    <label>
                      <span>Timezone</span>
                      <select defaultValue="(GMT+05:30) Asia/Kolkata">
                        <option>(GMT+05:30) Asia/Kolkata</option>
                      </select>
                    </label>
                  </div>
                </article>
              </div>

              <aside className="create-announcement-side">
                <article className="assets-table-card create-side-card">
                  <h3>Audience</h3>
                  <p>Who should see this announcement?</p>
                  <div className="create-audience-list">
                    {audience.map(([label, note, active]) => (
                      <label className={`create-audience-option ${active ? 'active' : ''}`} key={label}>
                        <input type="radio" name="audience" defaultChecked={active} />
                        <div>
                          <strong>{label}</strong>
                          {note ? <small>{note}</small> : null}
                        </div>
                      </label>
                    ))}
                  </div>
                  <div className="create-audience-note">This announcement will be visible to all 250 employees in the organization.</div>
                </article>

                <article className="assets-table-card create-side-card">
                  <h3>Visibility & Channels</h3>
                  <div className="create-checkbox-group">
                    <span>Visibility Options</span>
                    {visibilityOptions.map(([label, checked]) => (
                      <label key={label}><input type="checkbox" defaultChecked={checked} /> {label}</label>
                    ))}
                  </div>
                  <div className="create-checkbox-group">
                    <span>Notify via Channels</span>
                    {notifyOptions.map(([label, checked]) => (
                      <label key={label}><input type="checkbox" defaultChecked={checked} /> {label}</label>
                    ))}
                  </div>
                </article>

                <article className="assets-table-card create-side-card">
                  <h3>Additional Settings</h3>
                  <div className="create-settings-list">
                    {settings.map(([label, note, checked]) => (
                      <div className="create-toggle-row" key={label}>
                        <div>
                          <span>{label}</span>
                          <small>{note}</small>
                        </div>
                        <label className="create-switch">
                          <input type="checkbox" defaultChecked={checked} />
                          <span></span>
                        </label>
                      </div>
                    ))}
                  </div>
                </article>
              </aside>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetReturnRequestPage() {
  const checklist = [
    ['Request ID', 'REQ-8821'],
    ['Date', 'Oct 24, 2023'],
    ['Current Status', 'Draft'],
    ['Approver', 'IT Support'],
  ]

  return (
    <div className="employee-page assets-page assets-page-return">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-assets" setView={_setView} />
        <main className="employee-main assets-main">
          <header className="assets-topbar assets-return-topbar">
            <div className="assets-return-tabs" role="tablist" aria-label="Asset sections">
              <button type="button" className="assets-return-tab active" aria-selected="true">My Assets</button>
              <button type="button" className="assets-return-tab" aria-selected="false" onClick={() => _setView('employee-all-assets')}>All Assets</button>
            </div>
            <div className="assets-topbar-tools">
              <button type="button" className="assets-icon-btn" aria-label="Notifications">!</button>
              <button type="button" className="assets-avatar" aria-label="Profile">{userInitial}</button>
            </div>
          </header>

          <div className="assets-breadcrumb assets-return-breadcrumb">My Assets &gt; <strong>MacBook Pro</strong> &gt; <strong>Raise Request</strong></div>

          <section className="assets-return-page-head">
            <div>
              <h2>Raise Request</h2>
              <p>Submit details for your asset request</p>
            </div>
          </section>

          <section className="assets-return-layout">
            <div className="assets-return-main">
              <article className="assets-table-card assets-return-asset-card">
                <div className="assets-return-asset">
                  <div className="assets-detail-icon">MB</div>
                  <div>
                    <strong>MacBook Pro 14"</strong>
                    <span>Asset ID: AST-2023-042</span>
                  </div>
                </div>
                <div className="assets-return-asset-meta">
                  <span>Assigned: Jan 15, 2023</span>
                  <span className="assets-status-pill status-active">Active</span>
                </div>
              </article>

              <article className="assets-table-card assets-return-form-card">
                <div className="assets-return-head">
                  <div>
                    <h3>Request Details</h3>
                  </div>
                </div>

                <div className="assets-return-grid">
                  <label className="assets-return-field">
                    <span>Request Type *</span>
                    <select defaultValue="Select type">
                      <option>Select type</option>
                      <option>Return Request</option>
                      <option>Replacement Request</option>
                      <option>Repair Request</option>
                    </select>
                  </label>
                  <label className="assets-return-field">
                    <span>Reason *</span>
                    <select defaultValue="Select reason">
                      <option>Select reason</option>
                      <option>Upgrade needed</option>
                      <option>Damaged device</option>
                      <option>Role transition</option>
                    </select>
                  </label>
                </div>

                <div className="assets-return-priority">
                  <span>Priority Level</span>
                  <div className="assets-return-radio-row">
                    <label><input type="radio" name="priority" /> Low</label>
                    <label><input type="radio" name="priority" defaultChecked /> Medium</label>
                    <label><input type="radio" name="priority" /> High</label>
                  </div>
                </div>

                <label className="assets-return-field assets-return-field-full">
                  <span>Description *</span>
                  <div className="assets-return-text-meta">0/300 characters</div>
                  <textarea rows="5" placeholder="Provide detailed information about the request..." />
                </label>

                <div className="assets-return-upload-block">
                  <span className="assets-return-upload-label">Attachments (Optional)</span>
                  <button type="button" className="assets-return-upload-box">
                    <span className="assets-return-upload-icon">+</span>
                    <strong>Click to upload</strong>
                    <span>or drag and drop</span>
                    <small>PNG, JPG, PDF up to 10MB</small>
                  </button>
                </div>
              </article>
            </div>

            <aside className="assets-return-side">
              <article className="assets-table-card assets-return-summary-card">
                <h3>Request Summary</h3>
                <div className="assets-return-summary-list">
                  {checklist.map(([label, value]) => (
                    <div className="assets-return-summary-item" key={label}>
                      <span>{label}</span>
                      <strong className={label === 'Current Status' ? 'assets-summary-status' : ''}>{value}</strong>
                    </div>
                  ))}
                </div>
              </article>

              <div className="assets-return-note">
                <strong>What happens next?</strong>
                <p>Once submitted, your request will be routed to the IT department for review. Standard SLA for hardware issues is 24-48 hours.</p>
              </div>
            </aside>
          </section>

          <div className="assets-return-actions-bar">
            <button type="button" className="assets-secondary-btn" onClick={() => _setView('employee-asset-details')}>Cancel</button>
            <button type="button" className="assets-primary-btn" onClick={() => _setView('employee-asset-request-success')}>Submit Request</button>
          </div>
        </main>
      </div>
    </div>
  )
}
function _employeeAssetRequestSuccessPage() {
  const summary = [
    ['Request ID', 'REQ-8821'],
    ['Asset Name', 'MacBook Pro 14"'],
    ['Request Type', 'Issue'],
    ['Status', 'Pending'],
    ['Date', 'Today'],
  ]

  return (
    <div className="employee-page assets-page assets-page-return assets-page-request-success">
      <div className="employee-shell assets-shell">
        <EmployeeAssetsSidebar activeView="employee-asset-requests" setView={_setView} />
        <main className="employee-main assets-main assets-success-main">
          <div className="assets-success-shell">
            <article className="assets-table-card assets-success-card">
              <div className="assets-success-icon">âœ“</div>
              <h2>Request Submitted Successfully</h2>
              <p>Your asset request has been submitted and sent to IT team.</p>

              <div className="assets-success-section-title">Request Details</div>
              <div className="assets-success-summary">
                {summary.map(([label, value]) => (
                  <div className="assets-success-summary-item" key={label}>
                    <span>{label}</span>
                    <strong className={label === 'Status' ? 'assets-summary-status' : ''}>{value}</strong>
                  </div>
                ))}
              </div>

              <div className="assets-success-note">
                <strong>Confirmation email has been sent to your registered email address.</strong>
                <span>alex.carter@company.com</span>
              </div>

              <div className="assets-success-actions">
                <button type="button" className="assets-primary-btn" onClick={() => _setView('employee-assets')}>Go to My Assets</button>
                <button type="button" className="assets-secondary-btn" onClick={() => _setView('employee-asset-requests')}>View My Requests</button>
              </div>
            </article>
          </div>
        </main>
      </div>
    </div>
  )
}
  const renderAuthShell = () => (
      <main className={`app-shell ${e === 'signup' ? 'signup-shell' : ''}`}>
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark">H</div>
            <span>HRMS</span>
          </div>
          <nav className="top-links" aria-label="Support links">
            <a href="/">Documentation</a>
            <a href="/">Support</a>
            <a href="/">Privacy</a>
          </nav>
        </header>
        <section className={`hero-section ${e === 'candidate-dashboard' ? 'dashboard-mode' : ''} ${e === 'signup' ? 'signup-hero' : ''}`}>
          {e === 'candidate-dashboard' ? Ye() : e === 'employee-dashboard' ? Ee() : e === 'employee-profile' ? De() : e === 'employee-attendance' ? ke() : e === 'employee-calendar' ? Ae() : e === 'employee-leave' ? je() : e === 'employee-apply-leave' ? Me() : e === 'employee-payroll-portal' ? Pe() : e === 'employee-payroll-payslips' ? Fe() : e === 'employee-payroll-earnings' ? Ie() : e === 'employee-payroll-loans' ? Le() : e === 'employee-payroll-tax-form16' ? Re() : e === 'employee-payroll-it-declaration' ? ze() : e === 'employee-payroll-insurance' ? Be() : e === 'employee-payroll-reimbursements' ? Ge() : e === 'employee-personal-info' ? Ke() : (
            <>
              <div className={`login-card ${e === 'signup' ? 'signup-view' : ''}`}>
              {e === 'signup' ? _candidateRegistrationScreen() : e === 'login' ? we() : Te()}
              </div>
              {e === 'signup' ? (
                <footer className="footer-links signup-footer-links">
                  <button type="button" className="signup-footer-btn signup-footer-back" onClick={() => t('login')}>Back</button>
                  <span className="signup-footer-step">Step 1 of 7</span>
                  <div className="signup-footer-actions">
                    <button type="button" className="signup-footer-btn signup-footer-save" onClick={() => {
                      if (typeof document !== 'undefined') {
                        document.querySelector('.signup-form')?.requestSubmit()
                      }
                    }}>Save Changes</button>
                    <button type="button" className="signup-footer-btn signup-footer-next" onClick={() => {
                      if (typeof document !== 'undefined') {
                        document.querySelector('.signup-form')?.requestSubmit()
                      }
                    }}>Next Step</button>
                  </div>
                </footer>
              ) : (
                <footer className="footer-links">
                  <a href="/">Help Center</a>
                  <a href="/">IT Support</a>
                  <button type="button" className="footer-button" onClick={() => t('candidate-dashboard')}>Candidate Portal</button>
                </footer>
              )}
            </>
          )}
        </section>
      </main>
    )
  const screenRenderers = {
    'auth-shell': renderAuthShell,
    'candidate-dashboard': () => Ye(),
    'candidate-onboarding-step1': () => _candidateOnboardingStep1(),
    'candidate-onboarding-step2': () => _candidateOnboardingStep2(),
    'candidate-onboarding-step3': () => _candidateOnboardingStep3(),
    'candidate-onboarding-step4': () => _candidateOnboardingStep4(experienceType, setExperienceType),
    'candidate-onboarding-step5': () => et(),
    'candidate-onboarding-step6': () => tt(),
    'candidate-onboarding-success': () => nt(),
    'candidate-offer-status': () => rt(),
    'candidate-offer-review': () => it(),
    'hr-dashboard': () => _hrDashboardPage(),
    'hr-candidates': () => _hrCandidatesPage(),
    'hr-candidate-detail': () => _hrCandidateDetailPage(),
    'hr-bgv': () => _hrBgvPage(),
    'hr-onboarding': () => _hrOnboardingPage(),
    'hr-analytics': () => _hrAnalyticsPage(),
    'employee-dashboard': () => _employeeDashboardPage(),
    'employee-training': () => _employeeTrainingPage(_setView),
    'employee-leave-dashboard': () => _employeeCompanyDashboard(),
    'employee-profile': () => _employeeProfilePage(),
    'employee-attendance': () => _employeeAttendanceFigmaPage(),
    'employee-calendar': () => _employeeCalendarSharedPage(),
    'employee-leave-calendar': () => <EmployeeLeaveCalendarPage displayName={displayName} mockAppState={mockAppState} setView={_setView} />,
    'employee-leave-balance': () => <EmployeeLeaveBalanceBreakdownPage displayName={displayName} mockAppState={mockAppState} setView={_setView} />,
    'employee-leave-balance-breakdown': () => <EmployeeLeaveBalanceBreakdownPage displayName={displayName} mockAppState={mockAppState} setView={_setView} />,
    'employee-leave': () => _employeeLeaveSharedPage(),
    'employee-apply-leave': () => <EmployeeApplyLeavePage displayName={displayName} mockAppState={mockAppState} setShowSavePopup={setShowSavePopup} applyEmployeeMockAction={_applyEmployeeMockAction} setView={_setView} />,
    'employee-my-leave-requests': () => <EmployeeMyLeaveRequestsPage displayName={displayName} mockAppState={mockAppState} setView={_setView} />,
    'employee-leave-approvals': () => _employeeLeaveApprovalsDynamicPage(),
    'employee-time-sheet': () => _employeeTimeSheetDynamicPage(),
    'employee-payroll': () => _employeePayrollSharedPage(),
    'employee-announcements': () => _employeeAnnouncementsPage(),
    'employee-announcements-active': () => _employeeAnnouncementsActivePage(),
    'employee-announcements-scheduled': () => _employeeAnnouncementsScheduledPage(),
    'employee-announcements-expired': () => _employeeAnnouncementsExpiredPage(),
    'employee-announcements-create': () => _employeeCreateAnnouncementPage(),
    'employee-assets': () => _employeeAssetsPage(),
    'employee-assets-all': () => _employeeAllAssetsPage(),
    'employee-asset-requests': () => _employeeAssetRequestsPage(),
    'employee-asset-request-detail': () => _employeeAssetRequestDetailPage(),
    'employee-asset-details': () => _employeeAssetDetailsPage(),
    'employee-asset-return-request': () => _employeeAssetReturnRequestPage(),
    'employee-asset-request-success': () => _employeeAssetRequestSuccessPage(),
    'employee-payroll-portal': () => Pe(),
    'employee-payroll-admin': () => _payrollAdminDashboard(),
    'employee-payroll-admin-overview': () => _payrollAdminOverview(),
    'employee-payroll-admin-processing': () => _payrollAdminProcessing(),
    'employee-payroll-admin-reports': () => _payrollAdminReports(),
    'employee-payroll-admin-reimbursements': () => _payrollAdminReimbursements(),
    'employee-payroll-admin-approvals': () => _payrollAdminApprovals(),
    'employee-payroll-admin-pf-esi': () => _payrollAdminPfEsi(),
    'employee-payroll-admin-esi': () => _payrollAdminEsi(),
    'employee-payroll-payslips': () => Fe(),
    'employee-payroll-earnings': () => Ie(),
    'employee-payroll-loans': () => Le(),
    'employee-payroll-tax-form16': () => Re(),
    'employee-payroll-it-declaration': () => ze(),
    'employee-payroll-insurance': () => Be(),
    'employee-payroll-dependents': () => Ve(),
    'employee-payroll-statutory': () => He(),
    'employee-payroll-exit-ff': () => Ue(),
    'employee-payroll-settings-help': () => We(),
    'employee-payroll-reimbursements': () => Ge(),
    'employee-payroll-personal-info': () => Ke(),
    'employee-payroll-employment-info': () => qe(),
    'employee-payroll-bank-kyc': () => Je(),
  }
  const activeScreenConfig = resolveScreenConfig(e)
  const activeRenderer = activeScreenConfig ? screenRenderers[activeScreenConfig.renderer] : null
  const ActivePageRenderer = activeRenderer ?? renderAuthShell

  return (
    <>
      <AppErrorBoundary resetKey={e}>
        <ActivePageRenderer />
      </AppErrorBoundary>
      {showSavePopup ? (
        <div
          style={{
            position: 'fixed',
            bottom: '32px',
            right: '32px',
            backgroundColor: '#10b981',
            color: '#fff',
            padding: '16px 28px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px -3px rgba(0,0,0,0.2)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontWeight: 600,
            fontSize: '15px',
            animation: 'savePopupSlide 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <span style={{ fontSize: '20px' }}>?</span>
          <span>The details have been saved</span>
          <style>{`@keyframes savePopupSlide { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
        </div>
      ) : null}
    </>
  )
}



