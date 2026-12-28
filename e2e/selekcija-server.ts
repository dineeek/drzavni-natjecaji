import { createServer } from 'node:http';
import { text } from 'node:stream/consumers';
import { addDays, getToday } from '../src/utils/dates.ts';

export const BUILD_PORT = 4320;

interface IRecordChanges {
  SifraNatjecaja: string;
  RadnoMjestoNaziv?: string;
  DrzavnoTijeloNaziv?: string;
  UstrojstvenaJedinicaNaziv?: string;
  MjestoRada?: string;
  StrucnaSprema?: string;
  Koeficijent?: number;
  JeVjezbenik?: boolean;
  VrstaRadnogOdnosa?: string;
  hours?: number;
  daysLeft?: number;
}

export const createRecord = ({ daysLeft = 5, ...changes }: IRecordChanges) => ({
  ID: changes.SifraNatjecaja,
  RadnoMjestoNaziv: 'referent',
  DrzavnoTijeloNaziv: 'OPĆINSKI SUD U RIJECI',
  UstrojstvenaJedinicaNaziv: 'Pisarnica',
  MjestoRada: 'Rijeka',
  StrucnaSprema: 'Razina 4.2 HKO-a (SSS)',
  Koeficijent: 1.4,
  JeVjezbenik: false,
  VrstaRadnogOdnosa: 'Neodređeno',
  RokZaPrijavuISO8601: addDays(getToday(), daysLeft),
  ...changes
});

export type JobRecord = ReturnType<typeof createRecord>;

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
    let body: object = { Records: records };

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
