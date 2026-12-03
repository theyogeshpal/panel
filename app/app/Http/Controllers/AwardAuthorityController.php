<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AwardAuthorityController extends Controller
{
    public function index()
    {
        $designations = DB::table('designations')
            ->orderBy('designation_name', 'asc')
            ->get();

        $data = DB::table('award_authority')->first();

        $selected_ids = [];
        if ($data && !empty($data->designation_id)) {
            $selected_ids = array_filter(array_map('trim', explode(',', $data->designation_id)), function ($val) {
                return $val !== '' && is_numeric($val);
            });
            $selected_ids = array_values(array_unique($selected_ids));
        }

        $designations_data = collect([]);
        if (!empty($selected_ids)) {
            $designations_data = DB::table('designations')
                ->whereIn('id', $selected_ids)
                ->orderBy('designation_name', 'asc')
                ->get();
        }

        return view('award-authority.index', compact('designations', 'designations_data', 'selected_ids'));
    }

    public function storeOrUpdate(Request $request)
    {
        $request->validate([
            'designation_id' => 'nullable|array',
        ]);

        $ids = $request->designation_id ?? [];
        $ids_filtered = array_filter(array_map('trim', $ids), function ($val) {
            return $val !== '' && is_numeric($val);
        });
        $ids_csv = !empty($ids_filtered) ? implode(',', array_unique($ids_filtered)) : null;

        $existing = DB::table('award_authority')->first();

        if ($existing) {
            DB::table('award_authority')
                ->where('id', $existing->id)
                ->update([
                    'designation_id' => $ids_csv,
                    'updated_at' => now()
                ]);
            return redirect()->back()->with('success', 'Award Authority designations updated successfully!');
        } else {
            DB::table('award_authority')
                ->insert([
                    'designation_id' => $ids_csv,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);
            return redirect()->back()->with('success', 'Award Authority designations added successfully!');
        }
    }

    public function removeDesignation($id)
    {
        $existing = DB::table('award_authority')->first();

        if ($existing && !empty($existing->designation_id)) {
            $current_ids = array_filter(array_map('trim', explode(',', $existing->designation_id)));
            $updated_ids = array_diff($current_ids, [(string)$id, (int)$id]);
            $ids_csv = !empty($updated_ids) ? implode(',', $updated_ids) : null;

            DB::table('award_authority')
                ->where('id', $existing->id)
                ->update([
                    'designation_id' => $ids_csv,
                    'updated_at' => now()
                ]);

            return redirect()->back()->with('success', 'Designation removed from Award Authority successfully!');
        }

        return redirect()->back()->with('error', 'Award Authority record not found.');
    }
}

