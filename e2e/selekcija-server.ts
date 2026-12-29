import { createServer } from 'node:http';
import { text } from 'node:stream/consumers';
import { addDays, getToday } from '../src/utils/dates.ts';
import { OPEN_STATUS } from '../src/utils/fetch-jobs.ts';
import {
  type IJobRecord,
  PUBLIC_COMPETITION_ID
} from '../src/utils/parse-jobs.ts';

export const BUILD_PORT = 4820;

interface IRecordChanges extends Partial<IJobRecord> {
  SifraNatjecaja: string;
  StatusNaziv?: string;
  hours?: number;
  daysLeft?: number;
}

export const createRecord = ({
  daysLeft = 5,
  ...changes
}: IRecordChanges): JobRecord => ({
  ID: changes.SifraNatjecaja,
  RadnoMjestoNaziv: 'referent',
  DrzavnoTijeloNaziv: 'OPĆINSKI SUD U RIJECI',
  UstrojstvenaJedinicaNaziv: 'Pisarnica',
  MjestoRada: 'Rijeka',
  StrucnaSprema: 'Razina 4.2 HKO-a (SSS)',
  Podrucje: null,
  Polje: null,
  Zanimanje: 'upravna, ekonomska ili birotehnička struka ili gimnazija',
  TrazeniBrojIzvrsitelja: 1,
  VrstaNatjecajaID: PUBLIC_COMPETITION_ID,
  StatusNaziv: OPEN_STATUS,
  Koeficijent: 1.4,
  JeVjezbenik: false,
  VrstaRadnogOdnosa: 'Neodređeno',
  RokZaPrijavuISO8601: addDays(getToday(), daysLeft),
  ...changes
});

export interface JobRecord extends IJobRecord {
  StatusNaziv: string;
  hours?: number;
}

interface IFilter {
  Property: keyof JobRecord;
  Value: string | string[];
}

function filterRecords(records: JobRecord[], url = ''): JobRecord[] {
  const { searchParams } = new URL(url, 'http://localhost');
  const filters: IFilter[] = JSON.parse(searchParams.get('filters') ?? '[]');

  return records.filter(record =>
    filters.every(({ Property, Value }) =>
      [Value].flat().includes(String(record[Property]))
    )
  );
}

export interface ISelekcijaServer {
  serve: (records: JobRecord[]) => void;
  failWith: (status: number | undefined) => void;
  setPayBase: (payBase: string) => void;
  close: () => Promise<void>;
}

export async function startSelekcijaServer(
  port: number
): Promise<ISelekcijaServer> {
  let records: JobRecord[] = [];
  let failureStatus: number | undefined;
  let payBase = '1,035';
  const server = createServer(async (request, response) => {
    let body: object = { Records: filterRecords(records, request.url) };

    if (request.method === 'POST') {
      const { NatjecajID } = JSON.parse(await text(request));
      const record = records.find(({ ID }) => ID === NatjecajID);

      body = { Osnovica: payBase, BrojRadnihSati: record?.hours ?? null };
    }

    response
      .writeHead(failureStatus ?? 200, { 'Content-Type': 'application/json' })
      .end(JSON.stringify(body));
  });

  await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));

  return {
    serve: newRecords => {
      records = newRecords;
    },
    failWith: status => {
      failureStatus = status;
    },
    setPayBase: newPayBase => {
      payBase = newPayBase;
    },
    close: () =>
      new Promise<void>(resolve => {
        server.closeAllConnections();
        server.close(() => resolve());
      })
  };
}
