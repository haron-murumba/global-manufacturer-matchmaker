
# Global Manufacturer Matchmaker (GMM)

**Connecting businesses with vetted manufacturing partners worldwide.**

- Website: https://www.gmmglobal.cv
- GitHub: https://github.com/haron-murumba/global-manufacturer-matchmaker

## About GMM

Global Manufacturer Matchmaker (GMM) is a B2B manufacturing sourcing platform designed to help businesses identify suitable manufacturers, submit product requirements, request quotations, and compare manufacturing offers.

GMM aims to simplify global product sourcing by connecting businesses with vetted manufacturing partners across Asia and Europe.

## Key Features

### Customer Platform
- Customer registration and login.
- Create and manage sourcing projects.
- Upload CAD files and product specification documents.
- Enter product dimensions and technical requirements.
- Review project information and sourcing progress.
- View manufacturer matches and quotation information.

### Manufacturer Platform
- Manufacturer registration and account access.
- Manage company profiles and manufacturing capabilities.
- Review relevant sourcing opportunities.
- Respond to requests for quotations (RFQs).

### Administration
- Administrative dashboard.
- Manage customers and manufacturers.
- Review sourcing projects.
- Monitor RFQs and manufacturer matching.
- Support platform operations.

## Sourcing Workflow

1. A customer creates a sourcing project.
2. Product files and technical specifications are submitted.
3. Project information is reviewed.
4. GMM identifies potentially suitable manufacturers.
5. Requests for quotations are gathered.
6. Manufacturing offers can be reviewed and compared.

## Technology Stack

### Frontend
- Next.js
- React
- JavaScript
- CSS Modules

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose

### 3D Visualisation
- Three.js
- React Three Fiber
- React Three Drei

### Email Services
- Resend
- Zoho Mail for business email accounts

### Deployment and Infrastructure
- Vercel
- Render
- MongoDB Atlas

## Project Structure

```text
global-manufacturer-matchmaker/
├── backend/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   └── server.js
│
├── frontend-nextjs/
│   └── src/
│       ├── app/
│       ├── components/
│       └── lib/
│
├── cad-service/
├── docs/
└── README.md
```

## Local Development

### Prerequisites
- Node.js
- npm
- MongoDB connection

### 1. Clone the repository

```bash
git clone https://github.com/haron-murumba/global-manufacturer-matchmaker.git
cd global-manufacturer-matchmaker
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

Configure the required environment variables in `backend/.env`.

Start the backend:

```bash
npm start
```

### 3. Install frontend dependencies

Open another terminal from the project root:

```bash
cd frontend-nextjs
npm install
```

Configure the frontend environment variables in `frontend-nextjs/.env.local`.

Start the frontend:

```bash
npm run dev
```

The local frontend is available at:

http://localhost:3000

## CAD and 3D Preview

GMM supports CAD file and product specification uploads for manufacturing sourcing reference.

The current MVP includes basic 3D product geometry previews. Automatic extraction of dimensions and technical measurements from uploaded CAD files is not currently supported. Customers must enter and verify their technical specifications.

## Business Contact

- General Administration: admin@gmmglobal.cv
- IT Support: it@gmmglobal.cv
- Human Resources: hr@gmmglobal.cv
- Customer Care: care@gmmglobal.cv
- Feedback: feedback@gmmglobal.cv
- Marketing: marketing@gmmglobal.cv

Website: https://www.gmmglobal.cv

## Project Status

GMM is being developed as a B2B manufacturing sourcing platform, with ongoing improvements to customer workflows, manufacturer matching, quotation management, administration, and platform readiness.

---

**Global Manufacturer Matchmaker — Making global manufacturing sourcing easier.**
