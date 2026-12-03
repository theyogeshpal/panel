<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Form16OldTaxRegimeSlab extends Model
{
    protected $table = 'form16_old_tax_regime_slabs';
	protected $fillable = [
		'financial_year_id',
		'age',
		'type',
		'percentage',
		'status',
	];

}
