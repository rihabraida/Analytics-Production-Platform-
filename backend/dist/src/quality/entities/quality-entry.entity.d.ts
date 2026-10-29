export interface QualityRowDto {
    bpl: string;
    co2: string;
    sio2: string;
    mgo: string;
    cd: string;
    h2o: string;
}
export interface QualityEntryEntity {
    id: string;
    date: string;
    rawFeed: QualityRowDto;
    finalProduct: QualityRowDto;
    expectedFinal: QualityRowDto;
    gainBpl: string;
    notes: string;
    createdBy: string | null;
    createdByName: string | null;
    createdAt: string;
    updatedAt: string;
}
