import { useState } from 'react';

import SrcAWSForm from '../../Source/AWSForm';
import SrcAzureStorageForm from '../../Source/AzureStorageForm';
import SrcDB2Form from '../../Source/DB2Form';
import SrcDynamicsForm from '../../Source/DynamicsForm';
import SrcGCPStorageForm from '../../Source/GCPStorageForm';
import SrcMySQLForm from '../../Source/MySQLForm';
import SrcODATAForm from '../../Source/ODATAForm';
import SrcOracleForm from '../../Source/OracleForm';
import SrcPostgreSQLForm from '../../Source/PostgreSQLForm';
import SrcSAP4HANAForm from '../../Source/SAP4HANAForm';
import SrcSAPABAPForm from '../../Source/SAPABAPForm';
import SrcSybaseForm from '../../Source/SybaseForm';

import DestAWSForm from '../../Destination/AWSForm';
import DestAzureSqlServerForm from '../../Destination/AzureSqlServerForm';
import DestAzureStorageForm from '../../Destination/AzureStorageForm';
import DestDB2Form from '../../Destination/DB2Form';
import DestDataBricksForm from '../../Destination/DataBricksForm';
import DestFileserverForm from '../../Destination/FileserverForm';
import DestGCPBigQueryForm from '../../Destination/GCPBigQueryForm';
import DestGCPStorageForm from '../../Destination/GCPStorageForm';
import DestMySQLForm from '../../Destination/MySQLForm';
import DestOracleForm from '../../Destination/OracleForm';
import DestPostgreSQLForm from '../../Destination/PostgreSQLForm';
import DestRedshiftForm from '../../Destination/RedshiftForm';
import DestSnowflakeForm from '../../Destination/SnowflakeForm';
import DestSqlServerForm from '../../Destination/SqlServerForm';
import DestSybaseForm from '../../Destination/SybaseForm';
import DestTeradataForm from '../../Destination/TeradataForm';

const sourceForms: Record<string, React.ComponentType> = {
  AWSForm: SrcAWSForm,
  AzureStorageForm: SrcAzureStorageForm,
  DB2Form: SrcDB2Form,
  DynamicsForm: SrcDynamicsForm,
  GCPStorageForm: SrcGCPStorageForm,
  MySQLForm: SrcMySQLForm,
  ODATAForm: SrcODATAForm,
  OracleForm: SrcOracleForm,
  PostgreSQLForm: SrcPostgreSQLForm,
  SAP4HANAForm: SrcSAP4HANAForm,
  SAPABAPForm: SrcSAPABAPForm,
  SybaseForm: SrcSybaseForm,
};

const destinationForms: Record<string, React.ComponentType> = {
  AWSForm: DestAWSForm,
  AzureSqlServerForm: DestAzureSqlServerForm,
  AzureStorageForm: DestAzureStorageForm,
  DB2Form: DestDB2Form,
  DataBricksForm: DestDataBricksForm,
  FileserverForm: DestFileserverForm,
  GCPBigQueryForm: DestGCPBigQueryForm,
  GCPStorageForm: DestGCPStorageForm,
  MySQLForm: DestMySQLForm,
  OracleForm: DestOracleForm,
  PostgreSQLForm: DestPostgreSQLForm,
  RedshiftForm: DestRedshiftForm,
  SnowflakeForm: DestSnowflakeForm,
  SqlServerForm: DestSqlServerForm,
  SybaseForm: DestSybaseForm,
  TeradataForm: DestTeradataForm,
};

function App() {
  const [group, setGroup] = useState<'source' | 'destination'>('source');
  const forms = group === 'source' ? sourceForms : destinationForms;
  const names = Object.keys(forms);
  const [selected, setSelected] = useState(names[0]);

  const handleGroupChange = (g: 'source' | 'destination') => {
    setGroup(g);
    const newNames = Object.keys(g === 'source' ? sourceForms : destinationForms);
    setSelected(newNames[0]);
  };

  const Selected = forms[selected];

  return (
    <div className="flex h-screen w-screen bg-corporativo-8">
      <aside className="flex w-64 shrink-0 flex-col border-r bg-white">
        <div className="flex gap-1 p-2.5">
          <button
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
              group === 'source'
                ? 'bg-corporativo-1 text-white'
                : 'bg-corporativo-8 text-corporativo-2'
            }`}
            onClick={() => handleGroupChange('source')}
          >
            Source
          </button>
          <button
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
              group === 'destination'
                ? 'bg-corporativo-1 text-white'
                : 'bg-corporativo-8 text-corporativo-2'
            }`}
            onClick={() => handleGroupChange('destination')}
          >
            Destination
          </button>
        </div>
        <div className="flex flex-col gap-1 overflow-y-auto p-2.5">
          {names.map((n) => (
            <button
              key={n}
              onClick={() => setSelected(n)}
              className={`rounded-md px-3 py-2 text-left text-sm ${
                selected === n
                  ? 'bg-corporativo-6 font-medium text-corporativo-1'
                  : 'text-corporativo-2 hover:bg-corporativo-8'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        <div className="mx-auto max-w-3xl rounded-lg bg-white p-8 shadow">
          <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-corporativo-9">
            {group} / {selected}
          </div>
          <Selected />
        </div>
      </main>
    </div>
  );
}

export default App;
