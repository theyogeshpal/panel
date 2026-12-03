<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnnouncementType extends Model
{
    protected $fillable = [
        'name',
        'status',
    ];

    public function announcements()
    {
        return $this->hasMany('App\Models\Announcement', 'announcement_type_id');
    }
}
