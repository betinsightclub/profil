import unittest
from collections import Counter
from build_catalog import france, french_sports, stable_id, vienna_sports, xy

class CatalogTests(unittest.TestCase):
    def row(self, equip='E001', status='Non', lat=48.85, place='I751'):
        return dict(equip_numero=equip,inst_numero=place,inst_nom='Courts',new_name='Paris',
                    inst_hs_bool=status,dep_code='75',equip_type_name='Court de tennis',
                    equip_coordonnees=dict(lat=lat,lon=2.35),equip_nature='Intérieur',
                    ignored_contact='contact@example.org')
    def test_dedup_by_installation_and_sport(self):
        rows=list(france([self.row(),self.row(),self.row('E002')],'2026-12-13',Counter()))
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['details']['equipment_count'],2)
        self.assertEqual(rows[0]['details']['layouts'],['indoor'])
        self.assertFalse(rows[0]['is_published'])
        self.assertNotIn('example.org',str(rows[0]))
        self.assertEqual(rows[0]['id'],stable_id(rows[0]['source_key']))
    def test_bad_location_or_inactive_is_excluded_and_conflicts_are_held(self):
        stats=Counter()
        rows=list(france([self.row('E001','Oui'),self.row('E002',lat=0),self.row('E003',lat=48),
                           self.row('E004',lat=48.85)],'2026-12-13',stats))
        self.assertEqual(rows,[])
        self.assertEqual(stats['france_held_conflicting_sites'],1)
        self.assertEqual(stats['france_insufficient_equipment'],1)
        self.assertEqual(stats['france_inactive_or_unknown_equipment'],1)
        self.assertIsNone(xy('NaN',0))
    def test_no_padel_table_tennis_wall_or_generic_hippodrome(self):
        for label in ['Salle de tennis de table','Piste de padel','Mur de tennis','Hippodrome','But/Panier isolé de sport collectif']:
            self.assertEqual(french_sports(dict(equip_type_name=label,aps_name=['Tennis','Basket-Ball'])),[])
        self.assertEqual(vienna_sports('Tischtennishalle, Beachtennis'),[])
        self.assertEqual(vienna_sports('Tennishalle, Streetbasketball, Tischtennis'),['tennis','basketball'])
        self.assertEqual(french_sports(dict(equip_type_name='Salle multisports (gymnase)',aps_name=['Basket-Ball'])),['basketball'])
if __name__=='__main__':unittest.main()
