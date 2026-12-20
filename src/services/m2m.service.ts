export interface M2MOffer {
  id?: string;
  campaignId?: string;
  offererName?: string;
  offerName?: string;
  apr?: number;
  provisionValue?: number;
  epc?: number;
  approvalRate?: number;
  monthlyPayment?: number;
  url?: string;
  link?: string;
  status?: string;
  name?: string;
  features?: string[];
  category?: string;
  params?: Record<string, string>;
  comment?: string;
}

/**
 * Integracja bezpośrednia z webhookiem Make.com i API Money2Money została wyłączona.
 * Jedynym źródłem katalogu ofert jest serwerowy adapter pasażu Tomasz Money (/api/offers/catalog).
 * Ewentualne raportowanie prowizji (/provision) może zostać uruchomione wyłącznie po stronie serwera
 * po zatwierdzeniu przez właściciela i konfiguracji sekretów środowiskowych.
 */
export class M2mService {
  async getAllOffers(_categories: string[]): Promise<M2MOffer[]> {
    return [];
  }

  async getBestOffer(
    _amount: number,
    _term: number,
    _months: number,
    _categories?: string[],
    _incomeType?: string,
    _ageGroup?: string,
    _excludedBanks?: string[],
    _debtAmount?: number,
    _creditCardLimit?: number
  ): Promise<M2MOffer | null> {
    return null;
  }

  async getLoanOffers(_amount: number, _term: number, _interestRate: number): Promise<null> {
    return null;
  }
}

export const m2mService = new M2mService();