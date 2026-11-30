"use client";

import React, { useState, useEffect, useRef, Suspense, lazy } from "react";
import { Brand, CaralIcon, CaralBrandName, Icons } from "iconcaral2";

const SourceForms: Record<string, React.LazyExoticComponent<any>> = {
  "AWS": lazy(() => import("../form/Source/AWSForm")),
  "Azure SqlServer": lazy(() => import("../form/Destination/AzureSqlServerForm")),
  "Azure Storage": lazy(() => import("../form/Source/AzureStorageForm")),
  "DB2": lazy(() => import("../form/Source/DB2Form")),
  "Dynamics": lazy(() => import("../form/Source/DynamicsForm")),
  "GCP Storage": lazy(() => import("../form/Source/GCPStorageForm")),
  "MySQL": lazy(() => import("../form/Source/MySQLForm")),
  "ODATA": lazy(() => import("../form/Source/ODATAForm")),
  "Oracle": lazy(() => import("../form/Source/OracleForm")),
  "PostgreSQL": lazy(() => import("../form/Source/PostgreSQLForm")),
  "SAP 4HANA": lazy(() => import("../form/Source/SAP4HANAForm")),
  "SAP ABAP": lazy(() => import("../form/Source/SAPABAPForm")),
  "SqlServer": lazy(() => import("../form/Destination/SqlServerForm")),
  "Sybase": lazy(() => import("../form/Source/SybaseForm")),
};

const DestinationForms: Record<string, React.LazyExoticComponent<any>> = {
  "AWS": lazy(() => import("../form/Destination/AWSForm")),
  "Azure SqlServer": lazy(() => import("../form/Destination/AzureSqlServerForm")),
  "Azure Storage": lazy(() => import("../form/Destination/AzureStorageForm")),
  "DB2": lazy(() => import("../form/Destination/DB2Form")),
  "DataBricks": lazy(() => import("../form/Destination/DataBricksForm")),
  "Fileserver": lazy(() => import("../form/Destination/FileserverForm")),
  "GCP BigQuery": lazy(() => import("../form/Destination/GCPBigQueryForm")),
  "GCP Storage": lazy(() => import("../form/Destination/GCPStorageForm")),
  "MySQL": lazy(() => import("../form/Destination/MySQLForm")),
  "Oracle": lazy(() => import("../form/Destination/OracleForm")),
  "PostgreSQL": lazy(() => import("../form/Destination/PostgreSQLForm")),
  "Redshift": lazy(() => import("../form/Destination/RedshiftForm")),
  "Snowflake": lazy(() => import("../form/Destination/SnowflakeForm")),
  "SqlServer": lazy(() => import("../form/Destination/SqlServerForm")),
  "Sybase": lazy(() => import("../form/Destination/SybaseForm")),
  "Teradata": lazy(() => import("../form/Destination/TeradataForm")),
};

interface ConnectionOption {
  id: string;
  title: string;
  iconName: string;
  useBrand: boolean;
}

interface CreateConnectionFormProps {
  type: "source" | "destination";
  onCancel: () => void;
  onSubmit: (data: any) => void;
  onTestConnection?: (data: any) => boolean;
}

export default function CreateConnectionForm({ type, onCancel, onSubmit, onTestConnection }: CreateConnectionFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    dataSource: "",
    hostAddress: "",
    portNumber: "",
    userName: "",
    password: ""
  });
  
  const [extractedData, setExtractedData] = useState<any>(null);
  
  const [showPassword, setShowPassword] = useState(false);
  const [options, setOptions] = useState<ConnectionOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isConnectionTested, setIsConnectionTested] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchOptions = async () => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/connections");
        const data = await response.json();
        const rawOptions = type === "source" ? data.origins : data.destinations;
        const cleanOptions = rawOptions.map((opt: ConnectionOption) => ({
          ...opt,
          title: opt.title
            .replace(/ Source Connection/gi, "")
            .replace(/ Destination Connection/gi, "")
            .trim()
        }));
        setOptions(cleanOptions);
      } catch (error) {
        console.error("Error fetching connections:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchOptions();
  }, [type]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setIsConnectionTested(false);
  };

  const handleTestConnection = () => {
    // legacy check, replaced by DOM extraction on delegated click
  };

  const handleGlobalClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' && target.textContent?.trim() === 'Test Connection') {
       e.preventDefault();
       const form = target.closest('form');
       if (form) {
          const inputs = Array.from(form.querySelectorAll('input, select'));
          const data: any = {};
          inputs.forEach((input: any) => {
             let label = null;
             if (input.parentElement && input.parentElement.tagName === 'DIV') {
                label = input.parentElement.querySelector('label');
             }
             if (!label && input.parentElement?.parentElement && input.parentElement.parentElement.tagName === 'DIV') {
                label = input.parentElement.parentElement.querySelector('label');
             }
             if (label && label.textContent) {
                const key = label.textContent.toLowerCase().replace(/[^a-z0-9]/g, '');
                data[key] = input.value;
             }
          });
          
          const testPayload = { ...formData, ...data };
          
          if (onTestConnection) {
             const success = onTestConnection(testPayload);
             if (success) {
                setIsConnectionTested(true);
                setExtractedData(data);
             } else {
                setIsConnectionTested(false);
             }
          }
       }
    }
  };

  const handleCreateAction = () => {
    onSubmit({ ...formData, ...extractedData });
  };

  const handleOptionSelect = (opt: ConnectionOption) => {
    setFormData(prev => ({ ...prev, dataSource: opt.title }));
    setIsDropdownOpen(false);
    setIsConnectionTested(false);
  };

  const selectedOption = options.find(opt => opt.title === formData.dataSource);

  const renderIcon = (opt: ConnectionOption) => {
    if (!opt.iconName) return null;
    return opt.useBrand ? (
      <Brand name={opt.iconName as CaralBrandName} size="s" />
    ) : (
      <CaralIcon name={opt.iconName as Icons} size="s" />
    );
  };

  return (
    <div className="w-full h-full bg-white rounded-md shadow-sm border border-slate-200 flex flex-col p-8 overflow-auto">
      <h1 className="text-2xl font-bold text-slate-800 mb-6 pb-4 border-b border-slate-200">
        Create a new {type === "source" ? "Source" : "Destination"}
      </h1>

      <div className="flex-1 flex flex-col gap-10">
        <div className="grid grid-cols-2 gap-12 h-full">
          {/* Left Column: Source Configuration */}
          <div className="flex flex-col gap-6">
            <h2 className="text-lg font-semibold text-slate-800">
              {type === "source" ? "Source Configuration" : "Destination Configuration"}
            </h2>
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-700">Name conection</label>
              <input 
                type="text" 
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Name conection"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                required
              />
            </div>

            <div className="flex flex-col gap-2 relative" ref={dropdownRef}>
              <label className="text-sm font-medium text-slate-700">Data {type}</label>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 text-left flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  {isLoading ? (
                    "Cargando opciones..."
                  ) : selectedOption ? (
                    <>
                      {renderIcon(selectedOption)}
                      {selectedOption.title}
                    </>
                  ) : (
                    `Data ${type}`
                  )}
                </span>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </button>
              
              {isDropdownOpen && !isLoading && (
                <div className="absolute top-[72px] left-0 w-full bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-y-auto z-10">
                  {options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleOptionSelect(opt)}
                      className={`w-full text-left p-2.5 text-sm flex items-center gap-2 hover:bg-slate-50 transition-colors ${selectedOption?.id === opt.id ? 'bg-emerald-50 text-emerald-700' : 'text-slate-700'}`}
                    >
                      {renderIcon(opt)}
                      {opt.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Dynamic Credentials */}
          <div 
            className="flex-1 flex flex-col gap-6 [&>form]:!w-full [&>form]:!h-full [&_form_.mt-auto]:!hidden"
            onClickCapture={handleGlobalClick}
          >
            {formData.dataSource ? (
              <Suspense fallback={<div className="h-full flex items-center justify-center text-slate-400">Loading form...</div>}>
                {(() => {
                  const forms = type === "source" ? SourceForms : DestinationForms;
                  let FormComponent = forms[formData.dataSource];
                  
                  if (!FormComponent) {
                    const dsLower = formData.dataSource.toLowerCase();
                    const formKey = Object.keys(forms).find(key => {
                      const keyLower = key.toLowerCase();
                      
                      // Match SAP HANA / S/4HANA to SAP 4HANA
                      if (keyLower === 'sap 4hana' && (dsLower.includes('hana') || dsLower.includes('s/4hana'))) return true;
                      
                      // Match SAP ABAP
                      if (keyLower === 'sap abap' && dsLower.includes('abap')) return true;
                      
                      // Match ODATA forms (SAP OData, ODATA SAP ERP, ODATA SAP Business One, etc.)
                      if (keyLower === 'odata' && dsLower.includes('odata')) return true;

                      // Azure SQL Server
                      if (keyLower === 'azure sqlserver' && (dsLower.includes('azure sql') || dsLower.includes('azure sql server'))) return true;
                      
                      // MS SQL Server
                      if (keyLower === 'sqlserver' && (dsLower.includes('ms sql') || dsLower.includes('sql server'))) return true;

                      // AWS S3
                      if (keyLower === 'aws' && (dsLower.includes('aws') || dsLower.includes('amazon s3'))) return true;

                      // GCP BigQuery
                      if (keyLower === 'gcp bigquery' && (dsLower.includes('big query') || dsLower.includes('bigquery'))) return true;

                      // GCP Storage / Platform
                      if (keyLower === 'gcp storage' && (dsLower.includes('google cloud platform') || dsLower.includes('gcp') || dsLower.includes('google cloud storage'))) return true;

                      // DB2
                      if (keyLower === 'db2' && dsLower.includes('db2')) return true;

                      // Dynamics
                      if (keyLower === 'dynamics' && dsLower.includes('dynamics')) return true;
                      
                      // Fileserver
                      if (keyLower === 'fileserver' && dsLower.includes('file server')) return true;

                      // fallback to simple substring inclusion
                      return dsLower.includes(keyLower) || keyLower.includes(dsLower);
                    });
                    
                    if (formKey) {
                      FormComponent = forms[formKey];
                    }
                  }
                  
                  if (!FormComponent) {
                    return <div className="text-red-500">Form not found for: {formData.dataSource}</div>;
                  }
                  
                  return <FormComponent />;
                })()}
              </Suspense>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-md">
                Please select a Data {type} to configure credentials.
              </div>
            )}
          </div>
        </div>

        <div className="mt-auto flex justify-end gap-3 pt-6 border-t border-slate-200">
          <button 
            type="button" 
            onClick={onCancel}
            className="px-6 py-2.5 border border-slate-300 text-slate-700 font-medium text-sm rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={handleCreateAction}
            disabled={!isConnectionTested}
            className={`px-6 py-2.5 font-medium text-sm rounded-md shadow-sm transition-colors ${
              isConnectionTested 
                ? 'bg-[#0b1b3d] text-white hover:bg-[#0b1b3d]/90' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            Create {type === "source" ? "Source" : "Destination"}
          </button>
        </div>
      </div>
    </div>
  );
}
